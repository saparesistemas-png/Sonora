// Provedor fallback: ACE-Step 1.5 turbo num Space gratuito do Hugging Face
// mantido por terceiro. É síncrono (submit já espera o resultado) porque o
// event_id do Gradio foi feito para SSE contínuo e a retenção do resultado
// após desconectar não é garantida. Continua como padrão até o provedor GPU
// próprio ser ativado por variável de ambiente.
import { ProviderError, sniffMime, withRetry } from "../provider.js";

function spaceUrl() {
  return (process.env.ACE_STEP_SPACE_URL || "https://johnblick187-tk-ace-step.hf.space").replace(/\/$/, "");
}

async function generate(input, ctx) {
  const space = spaceUrl();
  const headers = { "Content-Type": "application/json" };
  const token = ctx?.hfToken || process.env.HF_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  const caption = [input.genreHint, input.prompt].filter(Boolean).join(", ") || "pop brasileiro, voz expressiva";
  // ACE-Step 1.5 turbo é um modelo destilado: 8 passos é o regime para o
  // qual ele foi treinado; subir passos aqui não melhora e pode degradar.
  // ATENÇÃO: array posicional acoplado à assinatura exata da função
  // `compose` deste Space. Não reordenar sem testar contra o Space.
  const data = [caption, input.instrumental ? "" : (input.lyrics || ""), Boolean(input.instrumental),
    input.durationSeconds, input.tempoHint || 0,
    input.keyHint || "", "4", input.language || "pt", "turbo", 8, 3.0, input.seed, true, 0.85, 2.0, 0.9];

  const join = await withRetry(async () => {
    let res;
    try {
      res = await fetch(`${space}/gradio_api/call/compose`, {
        method: "POST", headers, body: JSON.stringify({ data }),
        signal: AbortSignal.timeout(30000),
      });
    } catch (err) {
      throw new ProviderError("O motor gratuito ACE-Step não respondeu ao pedido (fila/cota do Hugging Face). Tente de novo em alguns minutos.",
        { code: "PROVIDER_BUSY", status: 502 });
    }
    if (!res.ok) {
      throw new ProviderError("O motor gratuito ACE-Step não aceitou o pedido agora (fila/cota do Hugging Face). Tente de novo em alguns minutos.",
        { code: "PROVIDER_BUSY", status: [429, 502, 503].includes(res.status) ? res.status : 502, retryable: [429, 502, 503].includes(res.status) });
    }
    return res;
  }, { attempts: 2, baseMs: 3000 });

  const { event_id } = await join.json();
  // Timeout do stream dimensionado para o total (join + stream + download)
  // caber no maxDuration de 300s da função e no abort de ~290s do cliente.
  let text;
  try {
    const stream = await fetch(`${space}/gradio_api/call/compose/${event_id}`, {
      headers, signal: AbortSignal.timeout(210000),
    });
    text = await stream.text();
  } catch (err) {
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      throw new ProviderError("A geração passou do tempo limite na fila gratuita. Tente novamente — durações menores (60s) costumam voltar mais rápido.",
        { code: "PROVIDER_TIMEOUT", status: 504 });
    }
    throw new ProviderError("Falha ao acompanhar a geração no motor gratuito. Tente novamente.", { code: "PROVIDER_ERROR", status: 502 });
  }
  let payload = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("data: ")) { try { payload = JSON.parse(line.slice(6)); } catch {} }
  }
  const first = Array.isArray(payload) ? payload[0] : null;
  const fileUrl = first?.url || (first?.path ? `${space}/gradio_api/file=${first.path}` : null);
  if (!fileUrl) {
    throw new ProviderError("O ACE-Step não retornou áudio desta vez (fila gratuita cheia ou cota diária). Tente novamente mais tarde.",
      { code: "PROVIDER_NO_AUDIO", status: 502 });
  }
  const audioRes = await fetch(fileUrl, { headers, signal: AbortSignal.timeout(45000) }).catch(() => null);
  if (!audioRes?.ok) {
    throw new ProviderError("O áudio foi gerado, mas o download falhou. Tente gerar novamente.",
      { code: "PROVIDER_DOWNLOAD_FAILED", status: 502 });
  }
  const buf = Buffer.from(await audioRes.arrayBuffer());
  return {
    model: "ace-step-1.5-turbo",
    engine: "ace-step",
    provider: "hf-space",
    mimeType: sniffMime(buf, audioRes.headers.get("content-type")),
    seed: input.seed,
    durationSeconds: input.durationSeconds,
    audioBase64: buf.toString("base64"),
    lyrics: input.lyrics || "",
    estimatedCostUsd: 0,
    metadata: Array.isArray(payload) ? payload[1] : null,
  };
}

export const aceSpaceProvider = {
  name: "hf-space",
  async: false,
  isConfigured: () => true,
  async submit(input, ctx) {
    const result = await generate(input, ctx);
    return { providerJobId: null, status: "done", result };
  },
  async poll() {
    // Provedor síncrono: submit já devolve o resultado; não há polling.
    throw new ProviderError("Este provedor não suporta acompanhamento de job.", { code: "PROVIDER_ERROR", status: 400, retryable: false });
  },
};
