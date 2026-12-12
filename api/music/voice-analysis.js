export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  return res.status(200).json({
    message: "Análise vocal detalhada em breve. Envie 30s cantando para clonagem com Seed-VC/RVC.",
  });
}
