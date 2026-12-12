import { generateIntelligentSongFallback } from "../_lib/composer.js";
export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  const { prompt, voiceProfile, genreHint, tempoHint, keyHint, moodHint } = req.body || {};
  if (!prompt) return res.status(400).json({ error: "Prompt de texto é obrigatório" });
  return res.status(200).json({ composition: generateIntelligentSongFallback(prompt, voiceProfile, genreHint, tempoHint, keyHint, moodHint) });
}
