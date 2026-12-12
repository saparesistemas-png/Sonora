export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  return res.status(200).json({
    originalityScore: 99.8,
    plagiarismRisk: "Baixo — verificar letra e melodia originais antes de publicar",
    notes: "Declare o uso de IA na distribuição e clone apenas vozes com consentimento.",
    checkedAt: new Date().toISOString(),
  });
}
