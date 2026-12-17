// Fila de geração do Sonora.
//
// POST /api/music/jobs        -> cria o job no provedor ativo.
//   Provedor assíncrono (Modal/RunPod): responde { status:"queued", jobToken }
//   Provedor síncrono (Space gratuito, fallback): espera e responde
//   { status:"done", result } — o cliente trata os dois do mesmo jeito.
// GET  /api/music/jobs?token= -> acompanha: { status, progress?, result? }
//   status: "queued" | "generating" | "done" | "error"
//
// Sem banco: o estado vive no provedor e o jobToken assinado carrega a
// referência. Se o cliente fechar a aba, pode retomar o polling com o token
// guardado localmente, dentro da janela de retenção do provedor.
import {
  activeProvider, cacheGet, cacheKey, cacheSet, getProvider,
  normalizeInput, ProviderError, readJobToken, signJobToken,
} from "../_lib/music/provider.js";
import { checkMonthlyLimit, hasAccessCode, LIMIT_ERROR } from "../_lib/music/limits.js";
import { applyProduction, buildProductionSheet } from "../_lib/music/production.js";

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  try {
    if (req.method === "POST") return await submit(req, res);
    if (req.method === "GET") return await poll(req, res);
    return res.status(405).json({ error: "Método não permitido" });
  } catch (err) {
    if (err instanceof ProviderError) {
      return res.status(err.status).json({ status: "error", error: err.message, code: err.code, retryable: err.retryable });
    }
    console.error("music/jobs", err?.message || err);
    return res.status(500).json({ status: "error", error: "Falha ao gerar música. Tente novamente.", code: "PROVIDER_ERROR" });
  }
}

// Produção profissional HENIZA: ficha + análise + masterização sobre o
// resultado do motor. Sem production:true, o fluxo antigo não muda.
function withProduction(result, sheet) {
  if (!sheet || !result) return { result, production: null };
  return applyProduction(result, sheet);
}

async function submit(req, res) {
  const body = req.body || {};
  if (!body.prompt && !body.lyrics) {
    return res.status(400).json({ status: "error", error: "Descreva a música ou envie a letra.", code: "INVALID_INPUT" });
  }
  const input = normalizeInput(body);
  const sheet = body.production ? buildProductionSheet(body, input) : null;
  const key = input.seedProvided ? cacheKey(input) : null;
  if (key) {
    const cached = cacheGet(key);
    if (cached) { const p = withProduction(cached, sheet); return res.status(200).json({ status: "done", cached: true, result: p.result, production: p.production }); }
  }
  const exempt = Boolean(body.hfToken) || hasAccessCode(body.accessCode);
  if (!checkMonthlyLimit(req, exempt)) {
    return res.status(429).json({ status: "error", ...LIMIT_ERROR });
  }
  const { name, provider, fellBack } = activeProvider();
  const ctx = { hfToken: body.hfToken || undefined };
  let submitted;
  try {
    submitted = await provider.submit(input, ctx);
  } catch (err) {
    // Fallback só em falha de submit de provedor próprio, e só porque o job
    // ainda não foi aceito — depois de aceito, trocar duplicaria a geração.
    if (name !== "hf-space" && err?.retryable) {
      const fallback = getProvider("hf-space");
      submitted = await fallback.submit(input, ctx);
      if (submitted.status === "done") {
        if (key) cacheSet(key, submitted.result);
        const p = withProduction(submitted.result, sheet);
        return res.status(200).json({ status: "done", provider: "hf-space", fellBack: true, result: p.result, production: p.production });
      }
    }
    throw err;
  }
  if (submitted.status === "done") {
    if (key) cacheSet(key, submitted.result);
    const p = withProduction(submitted.result, sheet);
    return res.status(200).json({ status: "done", provider: name, fellBack, result: p.result, production: p.production });
  }
  const jobToken = signJobToken({
    provider: name,
    providerJobId: submitted.providerJobId,
    input: { seed: input.seed, durationSeconds: input.durationSeconds, lyrics: input.lyrics },
    cacheKey: key,
    sheet,
  });
  return res.status(202).json({ status: submitted.status || "queued", provider: name, fellBack, jobToken, production: sheet ? { ficha: sheet } : null });
}

async function poll(req, res) {
  const token = req.query?.token || new URL(req.url, "http://localhost").searchParams.get("token");
  const payload = readJobToken(token);
  if (!payload?.provider || !payload?.providerJobId) {
    return res.status(400).json({ status: "error", error: "Job inválido ou expirado. Gere novamente.", code: "JOB_INVALID" });
  }
  const provider = getProvider(payload.provider);
  const state = await provider.poll(payload.providerJobId, { input: payload.input });
  if (state.status === "done" && payload.cacheKey) cacheSet(payload.cacheKey, state.result);
  const p = state.status === "done" ? withProduction(state.result, payload.sheet || null) : { result: state.result || null, production: null };
  return res.status(200).json({
    status: state.status,
    provider: payload.provider,
    progress: state.progress ?? null,
    result: p.result,
    production: p.production,
    error: state.error?.message || null,
    code: state.error?.code || null,
  });
}
