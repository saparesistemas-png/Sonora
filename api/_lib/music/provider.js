// Camada de provedor de geração musical do Sonora.
//
// Objetivo: desacoplar o app de qualquer motor específico. Hoje o padrão é o
// Space gratuito do Hugging Face (fallback, síncrono). Quando a conta GPU
// própria for aprovada/criada, basta configurar as variáveis de ambiente do
// provedor escolhido (Modal recomendado; RunPod como contingência) e trocar
// SONORA_PROVIDER — sem reescrever cliente nem endpoints.
//
// Contrato de um provedor:
//   submit(input, ctx) -> { providerJobId, status, result? }
//   poll(providerJobId, ctx) -> { status, progress?, result?, error? }
// status: "queued" | "generating" | "done" | "error"
// result: { model, engine, mimeType, seed, durationSeconds, audioBase64?,
//           audioUrl?, lyrics, estimatedCostUsd, metadata? }
//
// input normalizado:
//   { prompt, lyrics, instrumental, durationSeconds, seed, genreHint,
//     tempoHint, keyHint, language }
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { aceSpaceProvider } from "./providers/ace-space.js";
import { modalProvider } from "./providers/modal.js";
import { runpodProvider } from "./providers/runpod.js";

const PROVIDERS = {
  "hf-space": aceSpaceProvider,
  modal: modalProvider,
  runpod: runpodProvider,
};

export class ProviderError extends Error {
  constructor(message, { code = "PROVIDER_ERROR", status = 502, retryable = true } = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export function providerName() {
  const name = String(process.env.SONORA_PROVIDER || "hf-space").trim().toLowerCase();
  return PROVIDERS[name] ? name : "hf-space";
}

export function getProvider(name = providerName()) {
  return PROVIDERS[name] || aceSpaceProvider;
}

// Um provedor só é usado se estiver configurado; sem as variáveis dele,
// caímos para o Space gratuito em vez de quebrar a geração.
export function activeProvider() {
  const name = providerName();
  const provider = getProvider(name);
  if (name !== "hf-space" && typeof provider.isConfigured === "function" && !provider.isConfigured()) {
    return { name: "hf-space", provider: aceSpaceProvider, fellBack: true };
  }
  return { name, provider, fellBack: false };
}

// O ACE-Step só canta se receber letra: letra vazia = instrumental, mesmo
// com "voz" no prompt. E as tags de seção que ele reconhece são em inglês
// ([verse]/[chorus]); [Verso]/[Refrão] são tratados como texto qualquer e a
// voz entra tarde ou não entra. Por isso normalizamos aqui, no servidor,
// para valer em qualquer provedor (Modal, Space ou RunPod).
const TAG_MAP = [
  [/\[verso(\s*\d*)?\]/gi, "[verse]"],
  [/\[pr[ée][-\s]?refr[ãa]o\]/gi, "[pre-chorus]"],
  [/\[refr[ãa]o(\s+final)?\]/gi, "[chorus]"],
  [/\[ponte\]/gi, "[bridge]"],
  [/\[introdu[çc][ãa]o\]/gi, "[intro]"],
  [/\[final\]/gi, "[outro]"],
];

// Preset "arranjo humanizado": o turbo tende a loop quantizado, bateria
// reta e synth genérico — o "robotizado" que o Natanael ouviu. O antídoto
// no caption é descrever uma banda de verdade tocando junta: groove com
// swing/pocket, dinâmica entre verso e refrão, viradas, instrumentos reais
// nomeados por gênero brasileiro e espaço para respirar. Gênero eletrônico
// (funk/trap) não vira banda: humaniza o groove sem descaracterizar.
const HUMAN_COMMON =
  "human musicians playing together in one room, natural groove with subtle swing and laid-back pocket, " +
  "organic timing, dynamic build from soft intimate verse to bigger open chorus, breathing space between phrases, " +
  "no quantized loop, no generic synth, no robotic MIDI feel";
const GENRE_ARRANGEMENTS = [
  [/blues|soul|jazz|r&b|rnb/i, {
    bpm: 84,
    text: "live blues soul band, clean electric guitar with expressive bends and vibrato answering the vocal, " +
      "Hammond organ swells and warm Rhodes piano chords, groovy melodic electric bass, live drums with shuffle swing, " +
      "ghost notes and brush-like snare, tasteful horn section stabs in the chorus, soulful vocal with moderate melisma and audible breaths",
  }],
  [/sertanejo|mod[aã]o|viola caipira/i, {
    bpm: 96,
    text: "live Brazilian sertanejo band, acoustic guitar fingerpicking in the verses and loose strumming in the chorus, " +
      "accordion answering the vocal phrases, melodic electric bass with passing notes, live drums with ghost notes, " +
      "fills and crash accents on transitions, warm electric piano with sustain pedal",
  }],
  [/gospel|worship|louvor/i, {
    bpm: 72,
    text: "live worship band, piano with sustain pedal, ambient electric guitar, melodic bass, live drums with tom builds, " +
      "soft backing choir joining the final chorus, emotional dynamic swell",
  }],
  [/pagode|samba/i, {
    bpm: 100,
    text: "live pagode band, cavaquinho, pandeiro and tantan groove, surdo marking the swing, nylon guitar, " +
      "call-and-response backing vocals, playful rhythmic accents",
  }],
  [/forr[óo]|piseiro|xote|bai[ãa]o/i, {
    bpm: 140,
    text: "live forró band, accordion leading the melody, zabumba and triangle groove, acoustic guitar, " +
      "dancing swing, accordion fills answering the vocal",
  }],
  [/bossa|mpb/i, {
    bpm: 120,
    text: "live Brazilian MPB band, nylon-string guitar fingerstyle, brushed drums, upright bass walking lines, " +
      "piano with rich voicings, intimate warm room sound",
  }],
  [/funk|trap|phonk|eletr[ôo]nic|house|techno/i, {
    bpm: 0,
    text: "humanized groove, swung hi-hats with velocity variation, 808 bass slides, dynamic drops and risers, " +
      "punchy drums that breathe, not a flat repetitive loop",
  }],
  [/rock/i, {
    bpm: 120,
    text: "live rock band, real drums with fills, electric guitar riffs and arpeggios, melodic bass, " +
      "dynamic quiet verse and explosive chorus",
  }],
];
const DEFAULT_ARRANGEMENT = {
  bpm: 0,
  text: "live Brazilian pop band, acoustic guitar fingerpicking and strumming, piano with sustain pedal, " +
    "melodic electric bass with passing notes, live drums with ghost notes, fills and crash accents on transitions",
};

export function humanArrangement(prompt, genreHint = "") {
  const haystack = `${genreHint} ${prompt || ""}`;
  for (const [re, arrangement] of GENRE_ARRANGEMENTS) {
    if (re.test(haystack)) return arrangement;
  }
  return DEFAULT_ARRANGEMENT;
}

function autoLyrics(prompt, durationSeconds = 90) {
  // Letra original simples, linhas curtas e refrão cedo: é o formato que o
  // ACE-Step canta com clareza em português. O tema do pedido entra no refrão.
  const theme = String(prompt || "")
    .replace(/\b(sertanejo|universitário|forró|piseiro|pagode|bossa|mpb|funk|trap|gospel|worship|rock|pop|blues|soul|jazz|brasileiro|violão|sanfona|metais|marcante|voz|masculina|feminina|forte|animado|animada|expressiva|expressivo|emocionante|romântico|romântica|aço|baixo|marcado|refrão|grudento|cantar|cantando|canta|junto|afinada|claro|português|guitarra|bateria|piano|beat|grave|e|com|para|de|do|da|em|no|na|um|uma|muito|bem)\b/gi, " ")
    .replace(/(^|\s)(órgão|orgao)(?=\s|,|$)/gi, " ")
    .replace(/[,.;:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 42);
  // Hook de uma palavra só ("Expressiva") canta estranho: exige frase.
  const hook = theme && theme.length > 8 && theme.split(" ").length >= 2 && theme.split(" ").length <= 6 ? theme.charAt(0).toUpperCase() + theme.slice(1) : "Não fica parado, vai";
  return [
    "[chorus]",
    hook,
    "Deus já abriu o caminho",
    "Segue firme, confiante",
    "Nunca vai estar sozinho",
    "",
    "[verse]",
    "Não fica parado, vai",
    "Quem tem fé não volta atrás",
    "Levanta a cabeça, irmão",
    "Segue firme o coração",
    "",
    "[verse]",
    "A estrada chama teu nome",
    "O vento empurra você",
    "Quem nasceu para vencer",
    "Não tem medo de viver",
    // Música completa ganha pré-refrão e ponte: variação de estrutura é o
    // que quebra o loop e dá respiro/dinâmica ao arranjo.
    ...(durationSeconds > 65 ? [
      "",
      "[pre-chorus]",
      "Respira fundo e acredita",
      "A vitória está tão perto",
      "",
      "[bridge]",
      "Se o vento soprar mais forte",
      "Segura firme a tua fé",
    ] : []),
    "",
    "[chorus]",
    hook,
    "Deus já abriu o caminho",
    "Segue firme, confiante",
    "Nunca vai estar sozinho",
  ].join("\n");
}

function fitLyricsToDuration(lyrics, durationSeconds) {
  // Letra demais para a duração faz o modelo correr, pular linhas ou gastar
  // o clipe inteiro na intro. Clipe curto vai direto ao refrão.
  const lines = lyrics.split("\n");
  const sung = lines.filter((l) => l.trim() && !/^\[.*\]$/.test(l.trim()));
  const maxLines = durationSeconds <= 35 ? 8 : durationSeconds <= 65 ? 16 : durationSeconds <= 100 ? 24 : 32;
  if (sung.length <= maxLines) return lyrics;
  if (durationSeconds <= 35) {
    const chorusAt = lines.findIndex((l) => /^\[chorus\]/i.test(l.trim()));
    if (chorusAt >= 0) {
      const chorus = lines.slice(chorusAt).filter((l) => l.trim()).slice(0, 5);
      if (chorus.length > 2) return chorus.join("\n");
    }
  }
  let kept = 0;
  const out = [];
  for (const line of lines) {
    const isTag = /^\[.*\]$/.test(line.trim());
    if (!isTag && line.trim()) {
      if (kept >= maxLines) continue;
      kept++;
    }
    if (isTag && kept >= maxLines) continue;
    out.push(line);
  }
  return out.join("\n").trim();
}

export function normalizeLyrics(rawLyrics, { instrumental, prompt, durationSeconds }) {
  if (instrumental) return "";
  let lyrics = String(rawLyrics || "").trim();
  const sungLines = lyrics.split("\n").filter((l) => l.trim() && !/^\[.*\]$/.test(l.trim()));
  if (sungLines.length < 2) lyrics = autoLyrics(prompt, durationSeconds);
  for (const [re, tag] of TAG_MAP) lyrics = lyrics.replace(re, tag);
  if (!/\[(verse|chorus)\]/i.test(lyrics)) {
    const lines = lyrics.split("\n").map((l) => l.trim()).filter(Boolean);
    const half = Math.max(2, Math.ceil(lines.length / 2));
    lyrics = ["[verse]", ...lines.slice(0, half), "", "[chorus]", ...lines.slice(half)].join("\n");
  }
  return fitLyricsToDuration(lyrics, durationSeconds);
}

export function normalizeInput(body = {}) {
  const seedProvided = body.seed !== undefined && body.seed !== null && body.seed !== "" && Number.isFinite(Number(body.seed));
  const instrumental = Boolean(body.instrumental);
  const durationSeconds = Math.min(180, Math.max(10, Number(body.durationSeconds) || 90));
  let prompt = String(body.prompt || "").trim();
  // Presets "voz clara" + "arranjo humanizado": dicção inteligível e banda
  // de verdade tocando junta. Sem isto, o turbo entrega mix denso, loop
  // quantizado e synth genérico — som robotizado mesmo com a voz presente.
  const arrangement = humanArrangement(prompt, body.genreHint);
  const electronic = /funk|trap|phonk|eletr[ôo]nic|house|techno/i.test(`${body.genreHint || ""} ${prompt}`);
  prompt = [
    prompt,
    arrangement.text,
    electronic ? "" : HUMAN_COMMON,
    instrumental ? "" :
      "clear upfront lead vocal singing in Brazilian Portuguese, expressive human phrasing with breaths, " +
      "intelligible diction, polished balanced mix, no heavy autotune, no muddy bass",
  ].filter(Boolean).join(", ");
  if (instrumental && !/\binstrumental\b/i.test(prompt)) {
    prompt = [prompt, "instrumental, no vocals"].filter(Boolean).join(", ");
  }
  return {
    prompt,
    lyrics: normalizeLyrics(body.lyrics, { instrumental, prompt: body.prompt, durationSeconds }),
    instrumental,
    durationSeconds,
    seed: seedProvided ? Math.trunc(Number(body.seed)) : Math.floor(Math.random() * 2_147_483_647),
    seedProvided,
    genreHint: body.genreHint ? String(body.genreHint) : "",
    // BPM do gênero quando o usuário não escolheu: andamento coerente ajuda
    // o groove a assentar em vez de o modelo chutar um loop qualquer.
    tempoHint: Number(body.tempoHint) || arrangement.bpm || 0,
    keyHint: body.keyHint ? String(body.keyHint) : "",
    language: body.language ? String(body.language) : "pt",
  };
}

// Chave de cache: mesma direção + letra + seed + duração = mesma música.
// Só faz sentido reutilizar quando a seed foi explícita; com seed sorteada,
// cada pedido é uma tomada nova de propósito.
export function cacheKey(input) {
  const material = JSON.stringify([
    input.prompt, input.lyrics, input.instrumental, input.durationSeconds,
    input.seed, input.genreHint, input.tempoHint, input.keyHint, input.language,
  ]);
  return createHash("sha256").update(material).digest("hex");
}

// Cache em memória da instância serverless: acelera repetições dentro da
// mesma instância, mas não é compartilhado nem durável (limitação assumida
// até existir armazenamento próprio; o cache durável hoje é o do cliente,
// em IndexedDB). Guarda só resultados concluídos, com teto de entradas.
const resultCache = new Map();
const CACHE_MAX = 20;
export function cacheGet(key) {
  return resultCache.get(key) || null;
}
export function cacheSet(key, result) {
  if (!key || !result?.audioBase64) return;
  if (resultCache.size >= CACHE_MAX) resultCache.delete(resultCache.keys().next().value);
  resultCache.set(key, result);
}

// Token de job sem estado: codifica provedor + id do job no provedor +
// metadados, assinado com HMAC quando SONORA_JOB_SECRET está configurado.
// Assim o polling não precisa de banco e o cliente não forja ids de job.
// NUNCA inclua tokens do usuário (hfToken/código de acesso) neste token.
function jobSecret() {
  return process.env.SONORA_JOB_SECRET || "";
}
export function signJobToken(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString("base64url");
  const secret = jobSecret();
  if (!secret) return body;
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}
export function readJobToken(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body) return null;
  const secret = jobSecret();
  if (secret) {
    if (!sig) return null;
    const expected = createHmac("sha256", secret).update(body).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// Retry com backoff exponencial + jitter, só para falhas transitórias de
// submit (429/502/503/timeout de rede). Não usar depois que o provedor
// aceitou o job: repetir aí duplicaria custo e geraria duas músicas.
export async function withRetry(fn, { attempts = 3, baseMs = 2000 } = {}) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      const retryable = err?.retryable !== false && [429, 502, 503, 504].includes(err?.status ?? 502);
      if (!retryable || attempt === attempts - 1) throw err;
      const wait = baseMs * 2 ** attempt + Math.floor(Math.random() * 500);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastError;
}

export function sniffMime(buf, fallback) {
  const head = buf.subarray(0, 4).toString("latin1");
  if (head === "RIFF") return "audio/wav";
  if (head.startsWith("ID3") || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (head === "OggS") return "audio/ogg";
  if (head === "fLaC") return "audio/flac";
  return fallback && String(fallback).startsWith("audio/") ? fallback : "audio/wav";
}
