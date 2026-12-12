// Provedor recomendado: ACE-Step próprio rodando na Modal (GPU serverless
// scale-to-zero). O worker é nosso — ver worker/modal/ace_step_app.py — e
// expõe um contrato HTTP simples:
//
//   POST {SONORA_MODAL_ENDPOINT_URL}/submit   { input } -> { job_id, status }
//   GET  {SONORA_MODAL_ENDPOINT_URL}/status/{job_id}
//        -> { status: queued|generating|done|error, progress?, result?, error? }
//   result: { audio_base64, mime_type, seed, duration_seconds, model }
//
// Autenticação por bearer token compartilhado (SONORA_MODAL_TOKEN), que o
// worker confere. Sem as variáveis configuradas, este provedor fica inativo
// e o Sonora continua no fallback gratuito — nada quebra antes da conta
// Modal ser criada/aprovada.
import { ProviderError, withRetry } from "../provider.js";

function baseUrl() {
  return String(process.env.SONORA_MODAL_ENDPOINT_URL || "").replace(/\/$/, "");
}
function headers() {
  const h = { "Content-Type": "application/json" };
  if (process.env.SONORA_MODAL_TOKEN) h.Authorization = `Bearer ${process.env.SONORA_MODAL_TOKEN}`;
  return h;
}

function mapResult(raw, input) {
  if (!raw) return null;
  return {
    model: raw.model || "ace-step-1.5-turbo",
    engine: "ace-step",
    provider: "modal",
    mimeType: raw.mime_type || raw.mimeType || "audio/wav",
    seed: raw.seed ?? input?.seed,
    durationSeconds: raw.duration_seconds ?? raw.durationSeconds ?? input?.durationSeconds,
    audioBase64: raw.audio_base64 || raw.audioBase64 || null,
    audioUrl: raw.audio_url || raw.audioUrl || null,
    lyrics: input?.lyrics || "",
    // Estimativa bruta por música (A10, ~60s faturáveis); o custo real é
    // medido no painel da Modal e coberto pelo crédito do plano inicial.
    estimatedCostUsd: Number(process.env.SONORA_MODAL_COST_USD || 0.018),
    metadata: raw.metadata || null,
  };
}

export const modalProvider = {
  name: "modal",
  async: true,
  isConfigured: () => Boolean(baseUrl()),
  async submit(input) {
    const data = await withRetry(async () => {
      let res;
      try {
        res = await fetch(`${baseUrl()}/submit`, {
          method: "POST", headers: headers(),
          body: JSON.stringify({ input }),
          signal: AbortSignal.timeout(30000),
        });
      } catch {
        throw new ProviderError("O motor próprio (Modal) não respondeu ao pedido. Tente novamente.",
          { code: "PROVIDER_BUSY", status: 502 });
      }
      if (!res.ok) {
        throw new ProviderError("O motor próprio (Modal) recusou o pedido agora. Tente novamente em instantes.",
          { code: "PROVIDER_BUSY", status: [429, 502, 503].includes(res.status) ? res.status : 502, retryable: [429, 502, 503].includes(res.status) });
      }
      return res.json();
    });
    const jobId = data.job_id || data.jobId || data.id;
    if (!jobId && data.status !== "done") {
      throw new ProviderError("O motor próprio não devolveu um job válido.", { code: "PROVIDER_ERROR", status: 502 });
    }
    return {
      providerJobId: jobId || null,
      status: data.status === "done" ? "done" : "queued",
      result: data.status === "done" ? mapResult(data.result, input) : null,
    };
  },
  async poll(providerJobId, ctx) {
    let res;
    try {
      res = await fetch(`${baseUrl()}/status/${encodeURIComponent(providerJobId)}`, {
        headers: headers(), signal: AbortSignal.timeout(30000),
      });
    } catch {
      // Polling falho é transitório: o cliente tenta de novo com backoff.
      return { status: "generating", progress: null };
    }
    if (res.status === 404) {
      return { status: "error", error: { code: "PROVIDER_JOB_EXPIRED", message: "Este job expirou no motor de geração. Gere novamente." } };
    }
    if (!res.ok) return { status: "generating", progress: null };
    const data = await res.json().catch(() => null);
    if (!data) return { status: "generating", progress: null };
    if (data.status === "done") return { status: "done", progress: 1, result: mapResult(data.result, ctx?.input) };
    if (data.status === "error") {
      return { status: "error", error: { code: "PROVIDER_ERROR", message: data.error || "A geração falhou no motor próprio. Tente novamente." } };
    }
    return {
      status: data.status === "queued" ? "queued" : "generating",
      progress: typeof data.progress === "number" ? data.progress : null,
    };
  },
};
