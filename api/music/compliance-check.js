export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método não permitido" });
  // Verificação de originalidade ainda não implementada: não inventar score.
  return res.status(200).json({
    available: false,
    originalityScore: null,
    plagiarismRisk: null,
    notes: "Verificação automática de originalidade ainda não disponível. Declare o uso de IA na distribuição, confira letra e melodia originais antes de publicar e clone apenas vozes com consentimento.",
    checkedAt: new Date().toISOString(),
  });
}
