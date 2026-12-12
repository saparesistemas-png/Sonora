import { proceduralReArrange } from "../_lib/composer.js";
export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  const { currentSong, style } = req.body || {};
  if (!currentSong) return res.status(400).json({ error: "Música atual é obrigatória" });
  return res.status(200).json({ composition: proceduralReArrange(currentSong, style) });
}
