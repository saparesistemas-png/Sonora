export const config = { maxDuration: 300 };
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  const { prompt, lyrics, mode, instrumental } = req.body || {};
  if (!prompt && !lyrics) return res.status(400).json({ error: "Descreva a música ou envie a letra." });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Lyria exige chave Gemini de projeto pago. Use o motor ACE-Step gratuito.", code: "GEMINI_KEY_MISSING" });
  const isClip = mode === "clip";
  const model = isClip ? "lyria-3-clip-preview" : "lyria-3.5";
  const input = [isClip ? "Create a 30-second song clip." : "Create a full-length song, about two to three minutes.",
    instrumental ? "Instrumental only, no vocals." : "Sing in Brazilian Portuguese with clear diction.",
    prompt ? `Direction: ${prompt}` : "",
    lyrics ? `Lyrics:\n${lyrics}` : "Write original lyrics in Brazilian Portuguese.",
    "Original composition only. Do not imitate any existing artist."].filter(Boolean).join("\n");
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({ model, input }),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) return res.status(502).json({ error: "O Lyria recusou o pedido (chave/cota/filtros). Use o ACE-Step gratuito.", code: "LYRIA_ERROR" });
  let audioData, mimeType = "audio/mpeg"; const texts = [];
  for (const step of data?.steps || []) for (const block of step?.content || []) {
    if (block?.type === "audio" && block?.data) { audioData = block.data; mimeType = block.mime_type || mimeType; }
    else if (block?.type === "text" && block?.text) texts.push(block.text);
  }
  if (!audioData && data?.output_audio?.data) audioData = data.output_audio.data;
  if (!audioData) return res.status(502).json({ error: "O Lyria não retornou áudio.", code: "LYRIA_NO_AUDIO" });
  return res.status(200).json({ model, mimeType, audioBase64: audioData, lyrics: texts.join("\n"), estimatedCostUsd: isClip ? 0.04 : 0.08 });
}
