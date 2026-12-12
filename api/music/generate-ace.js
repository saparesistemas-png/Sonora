export const config = { maxDuration: 300 };
const dailyUsage = new Map();
function checkDailyLimit(req, hasOwnToken) {
  if (hasOwnToken) return true;
  const limit = Number(process.env.SONORA_MONTHLY_LIMIT) || 3;
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const day = new Date().toISOString().slice(0, 7);
  const key = `${day}:${ip}`;
  const used = dailyUsage.get(key) || 0;
  if (used >= limit) return false;
  dailyUsage.set(key, used + 1);
  return true;
}
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  try {
    const { prompt, lyrics, durationSeconds, genreHint, tempoHint, keyHint, instrumental, hfToken, accessCode, seed } = req.body || {};
    if (!prompt && !lyrics) return res.status(400).json({ error: "Descreva a música ou envie a letra." });
    const space = (process.env.ACE_STEP_SPACE_URL || "https://johnblick187-tk-ace-step.hf.space").replace(/\/$/, "");
    const headers = { "Content-Type": "application/json" };
    const validCodes = String(process.env.SONORA_ACCESS_CODES || "").split(",").map((c) => c.trim()).filter(Boolean);
    const hasAccessCode = Boolean(accessCode && validCodes.includes(String(accessCode).trim()));
    if (!checkDailyLimit(req, Boolean(hfToken) || hasAccessCode)) {
      return res.status(429).json({ error: "Limite gratuito do mês atingido (3 músicas completas). Volte no próximo mês ou use seu próprio token gratuito do Hugging Face para continuar.", code: "DAILY_LIMIT" });
    }
    const token = hfToken || process.env.HF_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;
    const caption = [genreHint, prompt].filter(Boolean).join(", ") || "pop brasileiro, voz expressiva";
    // ACE-Step 1.5 turbo é um modelo destilado: 8 passos é o regime para o
    // qual ele foi treinado; subir passos aqui não melhora e pode degradar.
    // Qualidade vem de duração menor, seed reutilizável e, no futuro, infra
    // própria com o modelo base. Seed fixa permite repetir uma boa tomada.
    const usedSeed = Number.isFinite(Number(seed)) && seed !== undefined && seed !== null && seed !== ""
      ? Math.trunc(Number(seed)) : Math.floor(Math.random() * 2_147_483_647);
    const usedDuration = Math.min(180, Math.max(10, Number(durationSeconds) || 90));
    const data = [caption, instrumental ? "" : (lyrics || ""), Boolean(instrumental),
      usedDuration, Number(tempoHint) || 0,
      keyHint || "", "4", "pt", "turbo", 8, 3.0, usedSeed, true, 0.85, 2.0, 0.9];
    let join = await fetch(`${space}/gradio_api/call/compose`, { method: "POST", headers, body: JSON.stringify({ data }), signal: AbortSignal.timeout(30000) });
    if (!join.ok && (join.status === 502 || join.status === 503 || join.status === 429)) {
      await new Promise((r) => setTimeout(r, 3000));
      join = await fetch(`${space}/gradio_api/call/compose`, { method: "POST", headers, body: JSON.stringify({ data }), signal: AbortSignal.timeout(30000) });
    }
    if (!join.ok) return res.status(502).json({ error: "O motor gratuito ACE-Step não aceitou o pedido agora (fila/cota do Hugging Face). Tente de novo em alguns minutos.", code: "ACE_JOIN_FAILED" });
    const { event_id } = await join.json();
    const stream = await fetch(`${space}/gradio_api/call/compose/${event_id}`, { headers, signal: AbortSignal.timeout(270000) });
    const text = await stream.text();
    let payload = null;
    for (const line of text.split("\n")) {
      if (line.startsWith("data: ")) { try { payload = JSON.parse(line.slice(6)); } catch {} }
    }
    const first = Array.isArray(payload) ? payload[0] : null;
    const fileUrl = first?.url || (first?.path ? `${space}/gradio_api/file=${first.path}` : null);
    if (!fileUrl) return res.status(502).json({ error: "O ACE-Step não retornou áudio desta vez (fila gratuita cheia ou cota diária). Tente novamente mais tarde.", code: "ACE_NO_AUDIO" });
    const audioRes = await fetch(fileUrl, { headers, signal: AbortSignal.timeout(60000) });
    if (!audioRes.ok) return res.status(502).json({ error: "O áudio foi gerado, mas o download falhou. Tente gerar novamente.", code: "ACE_DOWNLOAD_FAILED" });
    const buf = Buffer.from(await audioRes.arrayBuffer());
    const head = buf.subarray(0, 4).toString("latin1");
    const mimeType = head === "RIFF" ? "audio/wav"
      : head.startsWith("ID3") || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) ? "audio/mpeg"
      : head === "OggS" ? "audio/ogg" : head === "fLaC" ? "audio/flac"
      : (audioRes.headers.get("content-type") || "audio/wav");
    return res.status(200).json({ model: "ace-step-1.5-turbo", engine: "ace-step",
      mimeType, seed: usedSeed, durationSeconds: usedDuration,
      audioBase64: buf.toString("base64"), lyrics: lyrics || "", estimatedCostUsd: 0,
      metadata: Array.isArray(payload) ? payload[1] : null });
  } catch (err) {
    console.error("generate-ace", err?.message || err);
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      return res.status(504).json({ error: "A geração passou do tempo limite na fila gratuita. Tente novamente — durações menores (60s) costumam voltar mais rápido.", code: "ACE_TIMEOUT" });
    }
    return res.status(500).json({ error: "Falha ao gerar com o ACE-Step gratuito. Tente novamente.", code: "ACE_ERROR" });
  }
}
