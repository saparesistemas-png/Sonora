// Limite gratuito mensal por IP (memória da instância serverless).
// Limitação conhecida e assumida: reseta em cold start e não é compartilhado
// entre instâncias. Um limite durável exige armazenamento próprio (decisão
// separada); até lá, token próprio do usuário ou código de acesso liberam.
const usage = new Map();

export function checkMonthlyLimit(req, exempt) {
  if (exempt) return true;
  const limit = Number(process.env.SONORA_MONTHLY_LIMIT) || 3;
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const month = new Date().toISOString().slice(0, 7);
  const key = `${month}:${ip}`;
  const used = usage.get(key) || 0;
  if (used >= limit) return false;
  usage.set(key, used + 1);
  return true;
}

export function hasAccessCode(accessCode) {
  const valid = String(process.env.SONORA_ACCESS_CODES || "").split(",").map((c) => c.trim()).filter(Boolean);
  return Boolean(accessCode && valid.includes(String(accessCode).trim()));
}

export const LIMIT_ERROR = {
  error: "Limite gratuito do mês atingido (3 músicas completas). Volte no próximo mês ou use seu próprio token gratuito do Hugging Face para continuar.",
  code: "MONTHLY_LIMIT",
};
