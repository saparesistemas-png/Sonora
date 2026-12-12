// Provedor de contingência: ACE-Step próprio em endpoint serverless do
// RunPod (Docker nosso + handler com fila). Mesma lógica de geração do
// worker da Modal, empacotada em contêiner. Inativo até RUNPOD_API_KEY e
// RUNPOD_ENDPOINT_ID serem configurados (conta aprovada pelo usuário).
//
// API do RunPod: POST https://api.runpod.ai/v2/{endpoint}/run { input }
//                GET  https://api.runpod.ai/v2/{endpoint}/status/{jobId}
// O handler deve devolver output no formato:
//   { audio_base64, mime_type, seed, duration_seconds, model }
import { ProviderError, withRetry } from "../provider.js";

function endpoint() {
  return String(process.env.RUNPOD_ENDPOINT_ID || "").trim();
}
function headers() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${process.env.RUNPOD_API_KEY || ""}`,
  };
}
function mapResult(raw, input) {
  if (!raw) return null;
  const out = raw.output || raw;
  return {
    model: out.model || "ace-step-1.5-turbo",
    engine: "ace-step",
    provider: "runpod",
    mimeType: out.mime_type || out.mimeType || "audio/wav",
    seed: out.seed ?? input?.seed,
    durationSeconds: out.duration_seconds ?? out.durationSeconds ?? input?.durationSeconds,
    audioBase64: out.audio_base64 || out.audioBase64 || null,
    audioUrl: out.audio_url || out.audioUrl || null,
    lyrics: input?.lyrics || "",
    estimatedCostUsd: Number(process.env.SONORA_RUNPOD_COST_USD || 0.013),
    metadata: out.metadata || null,
  };
}

export const runpodProvider = {
  name: "runpod",
  async: true,
  isConfigured: () => Boolean(endpoint() && process.env.RUNPOD_API_KEY),
  async submit(input) {
    const data = await withRetry(async () => {
      let res;
      try {
        res = await fetch(`https://api.runpod.ai/v2/${endpoint()}/run`, {
          method: "POST", headers: headers(),
          body: JSON.stringify({ input }),
          signal: AbortSignal.timeout(30000),
        });
      } catch {
        throw new ProviderError("O motor próprio (RunPod) não respondeu ao pedido. Tente novamente.",
          { code: "PROVIDER_BUSY", status: 502 });
      }
      if (!res.ok) {
        throw new ProviderError("O motor próprio (RunPod) recusou o pedido agora. Tente novamente em instantes.",
          { code: "PROVIDER_BUSY", status: [429, 502, 503].includes(res.status) ? res.status : 502, retryable: [429, 502, 503].includes(res.status) });
      }
      return res.json();
    });
    if (!data.id) throw new ProviderError("O motor próprio não devolveu um job válido.", { code: "PROVIDER_ERROR", status: 502 });
    return { providerJobId: data.id, status: "queued", result: null };
  },
  async poll(providerJobId, ctx) {
    let res;
    try {
      res = await fetch(`https://api.runpod.ai/v2/${endpoint()}/status/${encodeURIComponent(providerJobId)}`, {
        headers: headers(), signal: AbortSignal.timeout(30000),
      });
    } catch {
      return { status: "generating", progress: null };
    }
    if (res.status === 404) {
      return { status: "error", error: { code: "PROVIDER_JOB_EXPIRED", message: "Este job expirou no motor de geração. Gere novamente." } };
    }
    if (!res.ok) return { status: "generating", progress: null };
    const data = await res.json().catch(() => null);
    if (!data) return { status: "generating", progress: null };
    // Status do RunPod: IN_QUEUE | IN_PROGRESS | COMPLETED | FAILED | CANCELLED | TIMED_OUT
    if (data.status === "COMPLETED") return { status: "done", progress: 1, result: mapResult(data, ctx?.input) };
    if (["FAILED", "CANCELLED", "TIMED_OUT"].includes(data.status)) {
      return { status: "error", error: { code: "PROVIDER_ERROR", message: "A geração falhou no motor próprio. Tente novamente." } };
    }
    return { status: data.status === "IN_QUEUE" ? "queued" : "generating", progress: null };
  },
};
