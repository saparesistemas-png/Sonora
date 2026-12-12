// Compatibilidade: endpoint síncrono antigo, agora um adaptador fino sobre
// a camada de provedor. O fluxo novo do cliente é /api/music/jobs (fila com
// estados). Este endpoint continua funcionando para qualquer chamador antigo.
import { activeProvider, normalizeInput, ProviderError } from "../_lib/music/provider.js";
import { checkMonthlyLimit, hasAccessCode, LIMIT_ERROR } from "../_lib/music/limits.js";

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  try {
    const body = req.body || {};
    if (!body.prompt && !body.lyrics) return res.status(400).json({ error: "Descreva a música ou envie a letra." });
    const exempt = Boolean(body.hfToken) || hasAccessCode(body.accessCode);
    if (!checkMonthlyLimit(req, exempt)) return res.status(429).json(LIMIT_ERROR);
    const input = normalizeInput(body);
    const { provider } = activeProvider();
    const submitted = await provider.submit(input, { hfToken: body.hfToken || undefined });
    if (submitted.status === "done") return res.status(200).json(submitted.result);
    // Provedor assíncrono: acompanha até concluir ou estourar o orçamento de
    // tempo desta função, devolvendo o mesmo contrato síncrono de antes.
    const deadline = Date.now() + 260000;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 3000));
      const state = await provider.poll(submitted.providerJobId, { input });
      if (state.status === "done") return res.status(200).json(state.result);
      if (state.status === "error") {
        return res.status(502).json({ error: state.error?.message || "A geração falhou. Tente novamente.", code: state.error?.code || "PROVIDER_ERROR" });
      }
    }
    return res.status(504).json({ error: "A geração passou do tempo limite. Tente novamente.", code: "PROVIDER_TIMEOUT" });
  } catch (err) {
    if (err instanceof ProviderError) return res.status(err.status).json({ error: err.message, code: err.code });
    console.error("generate-ace", err?.message || err);
    return res.status(500).json({ error: "Falha ao gerar música. Tente novamente.", code: "PROVIDER_ERROR" });
  }
}
