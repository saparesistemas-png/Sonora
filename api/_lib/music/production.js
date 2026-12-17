// Ferramenta própria de produção musical do Sonora (HENIZA).
//
// Não é um modelo fundacional novo — treinar um do zero é inviável a custo
// zero. É a nossa camada de produção sobre o motor aberto ACE-Step:
// direção musical -> ficha de produção -> tomadas -> análise objetiva ->
// recomendação da melhor -> masterização leve -> entrega.
//
// Este módulo é puro (sem rede): monta a ficha a partir do pedido e
// analisa/masteriza o WAV devolvido pelo motor. Ver
// docs/sonora-producao-propria.md para a arquitetura completa e limites.
import { humanArrangement } from "./provider.js";
import { encodeMp3, integratedLufs, masterTimbre, spectralProfile, stereoProfile, timbreScore, truePeakDb } from "./timbre.js";

const GENRES = [
  [/blues|soul|jazz|r&b|rnb/i, { nome: "Blues soul pop", tom: "Mi maior (E)", estrutura: "Intro de guitarra → verso → pré-refrão → refrão com metais → ponte → refrão final" }],
  [/sertanejo|mod[aã]o/i, { nome: "Sertanejo", tom: "Sol maior (G)", estrutura: "Intro de violão → verso → pré-refrão → refrão → ponte → refrão final" }],
  [/gospel|worship|louvor/i, { nome: "Gospel / worship", tom: "Ré maior (D)", estrutura: "Piano íntimo → verso → refrão crescente → ponte → refrão final com coro" }],
  [/pagode|samba/i, { nome: "Pagode / samba", tom: "Dó maior (C)", estrutura: "Intro de cavaquinho → verso → refrão em coro → ponte → refrão final" }],
  [/forr[óo]|piseiro|xote|bai[ãa]o/i, { nome: "Forró / piseiro", tom: "Sol maior (G)", estrutura: "Intro de sanfona → verso → refrão dançante → ponte → refrão final" }],
  [/bossa|mpb/i, { nome: "Bossa / MPB", tom: "Fá maior (F)", estrutura: "Violão de nylon → verso intimista → refrão → ponte → refrão suave" }],
  [/funk|trap|phonk/i, { nome: "Funk / trap BR", tom: "Lá menor (Am)", estrutura: "Intro → verso → refrão repetitivo → drop → refrão final" }],
  [/rock/i, { nome: "Rock nacional", tom: "Mi maior (E)", estrutura: "Riff de intro → verso contido → refrão de arena → ponte → refrão final" }],
];

export function buildProductionSheet(body = {}, input = {}) {
  const haystack = `${body.genreHint || ""} ${body.prompt || ""}`;
  const genre = GENRES.find(([re]) => re.test(haystack))?.[1] ||
    { nome: "Pop brasileiro", tom: "Dó maior (C)", estrutura: "Intro → verso → pré-refrão → refrão → ponte → refrão final" };
  const arrangement = humanArrangement(body.prompt, body.genreHint);
  const bpm = Number(input.tempoHint) || arrangement.bpm || 96;
  const sungLines = String(input.lyrics || "").split("\n")
    .filter((l) => l.trim() && !/^\[.*\]$/.test(l.trim()));
  const avgWords = sungLines.length
    ? sungLines.reduce((n, l) => n + l.trim().split(/\s+/).length, 0) / sungLines.length
    : 0;
  return {
    ferramenta: "Produção profissional HENIZA",
    genero: genre.nome,
    bpm,
    tomSugerido: input.keyHint || genre.tom,
    duracaoSegundos: input.durationSeconds || 90,
    estrutura: genre.estrutura,
    instrumentacao: arrangement.text,
    dinamica: "Verso íntimo e espaçoso, pré-refrão crescendo, refrão aberto e maior, ponte com respiro antes do refrão final",
    voz: input.instrumental
      ? "Instrumental, sem voz"
      : "Voz principal em primeiro plano, português brasileiro claro, fraseado humano com respirações, sem autotune pesado",
    letra: input.instrumental
      ? "Sem letra (instrumental)"
      : `${sungLines.length} linhas cantadas, média de ${avgWords.toFixed(1)} palavras por linha (métrica curta e cantável), refrão cedo`,
    masterizacao: "Master HENIZA: LUFS integrado (ponderação K) mirando -14, limiter lookahead próprio com teto -1 dBTP, polimento de timbre e entrega MP3 192 kbps leve para o celular",
    etapas: ["Ficha de produção", "Geração das tomadas", "Análise objetiva", "Masterização", "Entrega"],
  };
}

// --- WAV: leitura, análise e masterização ---------------------------------
// Suporta PCM 16/24/32 bits e float 32, que é o que os motores devolvem.
// Se o áudio não for WAV parseável, devolvemos null e o chamador entrega o
// original sem fingir que masterizou.

function parseWav(buf) {
  if (!buf || buf.length < 44 || buf.toString("latin1", 0, 4) !== "RIFF" ||
      buf.toString("latin1", 8, 12) !== "WAVE") return null;
  let fmt = null;
  let dataStart = -1;
  let dataLen = 0;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString("latin1", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "fmt ") {
      fmt = {
        format: buf.readUInt16LE(off + 8),
        channels: buf.readUInt16LE(off + 10),
        sampleRate: buf.readUInt32LE(off + 12),
        bits: buf.readUInt16LE(off + 22),
      };
    } else if (id === "data") {
      dataStart = off + 8;
      dataLen = Math.min(size, buf.length - dataStart);
      break;
    }
    off += 8 + size + (size % 2);
  }
  if (!fmt || dataStart < 0 || !fmt.channels || !fmt.sampleRate) return null;
  const bytesPerSample = Math.ceil(fmt.bits / 8);
  const frames = Math.floor(dataLen / (bytesPerSample * fmt.channels));
  if (frames < fmt.sampleRate / 2) return null;
  const channels = [];
  for (let ch = 0; ch < fmt.channels; ch++) channels.push(new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < fmt.channels; ch++) {
      const p = dataStart + (i * fmt.channels + ch) * bytesPerSample;
      let v = 0;
      if (fmt.format === 3 && fmt.bits === 32) v = buf.readFloatLE(p);
      else if (fmt.bits === 16) v = buf.readInt16LE(p) / 32768;
      else if (fmt.bits === 24) v = ((buf[p] | (buf[p + 1] << 8) | (buf[p + 2] << 16)) << 8 >> 8) / 8388608;
      else if (fmt.bits === 32) v = buf.readInt32LE(p) / 2147483648;
      else if (fmt.bits === 8) v = (buf[p] - 128) / 128;
      channels[ch][i] = Math.max(-1, Math.min(1, v));
    }
  }
  return { ...fmt, frames, channelsData: channels };
}

function writeWav16({ sampleRate, channelsData }) {
  const channels = Math.min(2, channelsData.length);
  const frames = channelsData[0].length;
  const buf = Buffer.alloc(44 + frames * channels * 2);
  buf.write("RIFF", 0, "latin1");
  buf.writeUInt32LE(36 + frames * channels * 2, 4);
  buf.write("WAVEfmt ", 8, "latin1");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "latin1");
  buf.writeUInt32LE(frames * channels * 2, 40);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const s = Math.max(-1, Math.min(1, channelsData[ch][i]));
      buf.writeInt16LE(Math.round(s < 0 ? s * 32768 : s * 32767), off);
      off += 2;
    }
  }
  return buf;
}

// Energia na faixa da voz (300–3400 Hz) via FFT em janelas, comparada com
// a energia total: heurística de "tem voz/canto presente", não é
// reconhecimento de voz. Rotulamos como estimativa na tela.
function voiceBandRatio(mono, sampleRate) {
  const win = 4096;
  const step = Math.max(win, Math.floor(mono.length / 24));
  const loBin = Math.max(1, Math.floor((300 * win) / sampleRate));
  const hiBin = Math.min(win / 2 - 1, Math.ceil((3400 * win) / sampleRate));
  let band = 0;
  let total = 0;
  const re = new Float64Array(win);
  const im = new Float64Array(win);
  for (let start = 0; start + win <= mono.length; start += step) {
    for (let i = 0; i < win; i++) {
      const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1));
      re[i] = mono[start + i] * hann;
      im[i] = 0;
    }
    // FFT radix-2 iterativa.
    for (let i = 1, j = 0; i < win; i++) {
      let bit = win >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let len = 2; len <= win; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < win; i += len) {
        let cwr = 1, cwi = 0;
        for (let k = 0; k < len / 2; k++) {
          const ur = re[i + k], ui = im[i + k];
          const vr = re[i + k + len / 2] * cwr - im[i + k + len / 2] * cwi;
          const vi = re[i + k + len / 2] * cwi + im[i + k + len / 2] * cwr;
          re[i + k] = ur + vr; im[i + k] = ui + vi;
          re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
          [cwr, cwi] = [cwr * wr - cwi * wi, cwr * wi + cwi * wr];
        }
      }
    }
    for (let bin = 1; bin < win / 2; bin++) {
      const power = re[bin] * re[bin] + im[bin] * im[bin];
      total += power;
      if (bin >= loBin && bin <= hiBin) band += power;
    }
  }
  return total > 0 ? Math.min(1, band / total) : 0;
}

export function analyzeWav(buf, targetSeconds = 90) {
  const wav = parseWav(buf);
  if (!wav) return null;
  const { sampleRate, frames, channelsData } = wav;
  const mono = new Float32Array(frames);
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (const ch of channelsData) s += ch[i];
    s /= channelsData.length;
    mono[i] = s;
    peak = Math.max(peak, Math.abs(s));
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / frames);
  // LUFS integrado BS.1770 (ponderação K + gates), componente próprio.
  const lufsEstimado = integratedLufs(channelsData, sampleRate);
  // Dinâmica e silêncio por janelas de 100 ms.
  const win = Math.max(1, Math.floor(sampleRate / 10));
  const levels = [];
  let silent = 0;
  for (let start = 0; start + win <= frames; start += win) {
    let e = 0;
    for (let i = start; i < start + win; i++) e += mono[i] * mono[i];
    const db = 10 * Math.log10(e / win + 1e-12);
    levels.push(db);
    if (db < -50) silent++;
  }
  levels.sort((a, b) => a - b);
  const pct = (p) => levels[Math.min(levels.length - 1, Math.floor(levels.length * p))] ?? -70;
  const dinamicaDb = Math.max(0, pct(0.95) - pct(0.2));
  const silencioPct = levels.length ? (silent / levels.length) * 100 : 100;
  const perfil = spectralProfile(mono, sampleRate);
  const voz = perfil ? perfil.vozFaixaPct / 100 : voiceBandRatio(mono, sampleRate);
  const estereo = stereoProfile(channelsData);
  const timbre = timbreScore(perfil, estereo);
  const picoVerdadeiroDb = truePeakDb(channelsData);
  const crestDb = rms > 0 && peak > 0 ? 20 * Math.log10(peak / rms) : 0;
  const duracao = frames / sampleRate;

  // Pontuação 0–100 transparente: cada critério aparece na tela.
  const criterios = {
    vozPresente: Math.round(Math.min(1, voz / 0.35) * 25),
    timbre: Math.round((timbre / 100) * 25),
    volume: Math.round(Math.max(0, 1 - Math.abs(lufsEstimado + 14) / 8) * 20),
    dinamica: Math.round(Math.min(1, dinamicaDb / 12) * 15),
    semSilencio: Math.round(Math.max(0, 1 - silencioPct / 40) * 10),
    duracao: Math.round(Math.max(0, 1 - Math.abs(duracao - targetSeconds) / Math.max(10, targetSeconds)) * 5),
  };
  const nota = Object.values(criterios).reduce((a, b) => a + b, 0);
  return {
    wav,
    analise: {
      duracaoSegundos: Number(duracao.toFixed(1)),
      lufsEstimado: Number(lufsEstimado.toFixed(1)),
      picoDb: Number((peak > 0 ? 20 * Math.log10(peak) : -70).toFixed(1)),
      dinamicaDb: Number(dinamicaDb.toFixed(1)),
      silencioPct: Number(silencioPct.toFixed(1)),
      vozFaixaPct: Number((voz * 100).toFixed(1)),
      timbre,
      perfilEspectral: perfil,
      estereo,
      picoVerdadeiroDb: Number(picoVerdadeiroDb.toFixed(1)),
      crestDb: Number(crestDb.toFixed(1)),
      nota,
      criterios,
    },
  };
}

export function masterWav(wav, lufsEstimado, targetLufs = -14) {
  // Ganho para o alvo de streaming com teto de pico -1 dB: se o ganho
  // estouraria o teto, ganha só até o teto (sem limiter inventado).
  let peak = 0;
  for (const ch of wav.channelsData) {
    for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
  }
  if (!peak) return null;
  const ceiling = Math.pow(10, -1 / 20);
  const gain = Math.min(Math.pow(10, (targetLufs - lufsEstimado) / 20), ceiling / peak);
  const fadeIn = Math.floor(wav.sampleRate * 0.01);
  const fadeOut = Math.floor(wav.sampleRate * 0.3);
  const frames = wav.channelsData[0].length;
  const out = wav.channelsData.slice(0, 2).map((ch) => {
    const copy = new Float32Array(ch.length);
    for (let i = 0; i < ch.length; i++) {
      let g = gain;
      if (i < fadeIn) g *= i / fadeIn;
      if (i > frames - fadeOut) g *= (frames - i) / fadeOut;
      copy[i] = ch[i] * g;
    }
    return copy;
  });
  return {
    buffer: writeWav16({ sampleRate: wav.sampleRate, channelsData: out }),
    ganhoDb: Number((20 * Math.log10(gain)).toFixed(1)),
  };
}

// Aplica análise + masterização a um resultado do motor. Se o áudio não
// for WAV parseável, devolve o resultado original com a ficha e o aviso
// honesto de que a masterização não foi aplicada.
export function applyProduction(result, sheet) {
  if (!result?.audioBase64) return { result, production: { ficha: sheet, masterizado: false } };
  try {
    const buf = Buffer.from(result.audioBase64, "base64");
    const analyzed = analyzeWav(buf, sheet?.duracaoSegundos || result.durationSeconds || 90);
    if (!analyzed) {
      return { result, production: { ficha: sheet, masterizado: false, aviso: "Áudio fora do formato WAV: entregue sem masterização." } };
    }
    const mastered = masterTimbre(analyzed.wav, -14);
    // Entrega leve: MP3 192 kbps (cerca de 8x menor que o WAV no celular).
    // Se o encoder falhar, entrega o WAV masterizado sem fingir MP3.
    let audioBuffer; let mimeType; let formato;
    try {
      audioBuffer = encodeMp3(mastered.channelsData, analyzed.wav.sampleRate, 192);
      mimeType = "audio/mpeg"; formato = "MP3 192 kbps";
    } catch {
      audioBuffer = writeWav16({ sampleRate: analyzed.wav.sampleRate, channelsData: mastered.channelsData });
      mimeType = "audio/wav"; formato = "WAV 16-bit";
    }
    return {
      result: { ...result, mimeType, audioBase64: audioBuffer.toString("base64") },
      production: {
        ficha: sheet,
        masterizado: true,
        analise: analyzed.analise,
        ganhoMasterDb: mastered.ganhoDb,
        reducaoLimiterDb: mastered.reducaoMaxDb,
        lufsAntes: mastered.lufsAntes,
        lufsDepois: mastered.lufsDepois,
        truePeakDb: mastered.truePeakDb,
        formatoEntrega: formato,
        tamanhoKb: Math.round(audioBuffer.length / 1024),
        alvoLufs: -14,
      },
    };
  } catch {
    return { result, production: { ficha: sheet, masterizado: false, aviso: "Falha na análise: áudio entregue como gerado." } };
  }
}
