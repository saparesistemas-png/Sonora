// Componentes próprios de timbre do Sonora (HENIZA) — "engenheiro Harvard"
// como função técnica interna de áudio/ML: medição séria, DSP próprio e
// entrega leve, sem depender de biblioteca de masterização de terceiros.
//
// Componentes produzidos aqui:
//  1. LUFS integrado com ponderação K (BS.1770) e gates absoluto/relativo.
//  2. True-peak estimado por sobreamostragem 4x (interpolação cúbica).
//  3. Limiter lookahead próprio (5 ms) com release suave: permite subir
//     para -14 LUFS sem esmagar nem clipar no MP3.
//  4. Polimento de timbre leve: high-pass 25 Hz (tira lama/sub inaudível),
//     largura estéreo discreta quando há correlação saudável.
//  5. Análise espectral rica: bandas, centroide, rolloff, flatness,
//     aspereza, lama, crest factor, correlação estéreo — nota de timbre.
//  6. Entrega MP3 192 kbps (encoder LAME via @breezystack/lamejs, LGPL-3.0,
//     usado sem modificação; ver docs/sonora-teto-de-timbre.md).

import lamejs from "@breezystack/lamejs";

// --- Biquads -----------------------------------------------------------------
function biquadCoeffsShelf(sr) {
  // Shelf de alta frequência da ponderação K (BS.1770).
  const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
  const K = Math.tan((Math.PI * f0) / sr);
  const Vh = Math.pow(10, G / 20);
  const Vb = Math.pow(Vh, 0.4996667741545416);
  const a0 = 1 + K / Q + K * K;
  return {
    b0: (Vh + (Vb * K) / Q + K * K) / a0,
    b1: (2 * (K * K - Vh)) / a0,
    b2: (Vh - (Vb * K) / Q + K * K) / a0,
    a1: (2 * (K * K - 1)) / a0,
    a2: (1 - K / Q + K * K) / a0,
  };
}
function biquadCoeffsHighpass(sr, f0 = 38.13547087602444, Q = 0.5003270373238773) {
  const K = Math.tan((Math.PI * f0) / sr);
  const a0 = 1 + K / Q + K * K;
  return { b0: 1 / a0, b1: -2 / a0, b2: 1 / a0, a1: (2 * (K * K - 1)) / a0, a2: (1 - K / Q + K * K) / a0 };
}
function runBiquad(input, c) {
  const out = new Float32Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
  return out;
}

// LUFS integrado BS.1770: ponderação K por canal, blocos de 400 ms com
// 75% de overlap, gate absoluto -70 LUFS e gate relativo -10 LU.
export function integratedLufs(channelsData, sampleRate) {
  const shelf = biquadCoeffsShelf(sampleRate);
  const hp = biquadCoeffsHighpass(sampleRate);
  const filtered = channelsData.slice(0, 2).map((ch) => runBiquad(runBiquad(ch, shelf), hp));
  const frames = filtered[0]?.length || 0;
  const block = Math.floor(sampleRate * 0.4);
  const hop = Math.floor(sampleRate * 0.1);
  if (!frames || frames < block) return -70;
  const weights = filtered.length === 2 ? [1, 1] : [1];
  const blockPower = [];
  for (let start = 0; start + block <= frames; start += hop) {
    let p = 0;
    for (let ch = 0; ch < filtered.length; ch++) {
      let e = 0;
      const d = filtered[ch];
      for (let i = start; i < start + block; i++) e += d[i] * d[i];
      p += weights[ch] * (e / block);
    }
    blockPower.push(p);
  }
  const loud = (powers) => -0.691 + 10 * Math.log10(powers.reduce((a, b) => a + b, 0) / powers.length + 1e-12);
  const abs = blockPower.filter((p) => -0.691 + 10 * Math.log10(p + 1e-12) > -70);
  if (!abs.length) return -70;
  const relGate = loud(abs) - 10;
  const gated = abs.filter((p) => -0.691 + 10 * Math.log10(p + 1e-12) > relGate);
  return gated.length ? loud(gated) : loud(abs);
}

// True-peak estimado: interpolação Catmull-Rom 4x entre amostras.
export function truePeakDb(channelsData) {
  let peak = 0;
  for (const ch of channelsData.slice(0, 2)) {
    for (let i = 0; i < ch.length; i++) {
      peak = Math.max(peak, Math.abs(ch[i]));
      if (i > 0 && i < ch.length - 2) {
        const p0 = ch[i - 1], p1 = ch[i], p2 = ch[i + 1], p3 = ch[i + 2];
        for (const t of [0.25, 0.5, 0.75]) {
          const v = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
          peak = Math.max(peak, Math.abs(v));
        }
      }
    }
  }
  return peak > 0 ? 20 * Math.log10(peak) : -70;
}

// --- Análise espectral rica --------------------------------------------------
const BANDS = [
  ["sub", 20, 60], ["graves", 60, 250], ["medios", 250, 2000],
  ["presenca", 2000, 6000], ["ar", 6000, 16000],
];
export function spectralProfile(mono, sampleRate) {
  const win = 4096;
  const step = Math.max(win, Math.floor(mono.length / 32));
  const bandPower = Object.fromEntries(BANDS.map(([n]) => [n, 0]));
  let total = 0, centroidSum = 0, flatSum = 0, windows = 0, voice = 0;
  const spectrum = new Float64Array(win / 2);
  const re = new Float64Array(win), im = new Float64Array(win);
  for (let start = 0; start + win <= mono.length; start += step) {
    for (let i = 0; i < win; i++) {
      re[i] = mono[start + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1)));
      im[i] = 0;
    }
    for (let i = 1, j = 0; i < win; i++) {
      let bit = win >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= win; len <<= 1) {
      const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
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
    let logSum = 0, linSum = 0, bins = 0;
    for (let bin = 1; bin < win / 2; bin++) {
      const power = re[bin] * re[bin] + im[bin] * im[bin];
      const freq = (bin * sampleRate) / win;
      spectrum[bin] += power;
      total += power;
      centroidSum += freq * power;
      if (freq >= 300 && freq <= 3400) voice += power;
      for (const [name, lo, hi] of BANDS) if (freq >= lo && freq < hi) bandPower[name] += power;
      if (freq >= 100 && freq <= 12000) { logSum += Math.log(power + 1e-12); linSum += power; bins++; }
    }
    if (bins && linSum > 0) flatSum += Math.exp(logSum / bins) / (linSum / bins);
    windows++;
  }
  if (!total || !windows) return null;
  const bandasPct = Object.fromEntries(BANDS.map(([n]) => [n, Number(((bandPower[n] / total) * 100).toFixed(1))]));
  let acc = 0, rolloff = sampleRate / 2;
  const specTotal = spectrum.reduce((a, b) => a + b, 0);
  for (let bin = 1; bin < win / 2; bin++) {
    acc += spectrum[bin];
    if (acc >= specTotal * 0.85) { rolloff = (bin * sampleRate) / win; break; }
  }
  return {
    bandasPct,
    centroideHz: Math.round(centroidSum / total),
    rolloff85Hz: Math.round(rolloff),
    flatness: Number((flatSum / windows).toFixed(3)),
    vozFaixaPct: Number(((voice / total) * 100).toFixed(1)),
  };
}

export function stereoProfile(channelsData) {
  if (channelsData.length < 2) return { correlacao: 1, larguraPct: 0 };
  const [l, r] = channelsData;
  let ll = 0, rr = 0, lr = 0, mid = 0, side = 0;
  const step = Math.max(1, Math.floor(l.length / 200000));
  for (let i = 0; i < l.length; i += step) {
    ll += l[i] * l[i]; rr += r[i] * r[i]; lr += l[i] * r[i];
    const m = (l[i] + r[i]) / 2, s = (l[i] - r[i]) / 2;
    mid += m * m; side += s * s;
  }
  const corr = ll && rr ? lr / Math.sqrt(ll * rr) : 0;
  return {
    correlacao: Number(corr.toFixed(2)),
    larguraPct: Number((mid + side > 0 ? (side / (mid + side)) * 100 : 0).toFixed(1)),
  };
}

// Nota de timbre 0-100 a partir do perfil: penaliza lama (graves/sub demais),
// aspereza (presença excessiva), falta de ar, flatness de ruído e estéreo
// colapsado ou fora de fase. Heurística transparente, não é ouvido humano.
export function timbreScore(profile, stereo) {
  if (!profile) return 50;
  const b = profile.bandasPct;
  let score = 100;
  if (b.sub > 12) score -= (b.sub - 12) * 1.2;
  if (b.graves > 42) score -= (b.graves - 42) * 0.9;
  if (b.graves < 8) score -= (8 - b.graves) * 1.5;
  if (b.presenca > 30) score -= (b.presenca - 30) * 1.1;
  if (b.ar < 2) score -= (2 - b.ar) * 6;
  if (b.ar > 22) score -= (b.ar - 22) * 0.8;
  if (profile.flatness > 0.35) score -= (profile.flatness - 0.35) * 60;
  if (profile.centroideHz < 900) score -= 8;
  if (profile.centroideHz > 5200) score -= 8;
  if (stereo && stereo.correlacao < 0) score -= 12;
  if (stereo && stereo.larguraPct < 2) score -= 4;
  return Math.max(0, Math.min(100, Math.round(score)));
}

// --- Master próprio: polimento + limiter lookahead ---------------------------
function polish(channelsData, sampleRate, stereo) {
  const hp = biquadCoeffsHighpass(sampleRate, 25, 0.7071);
  let out = channelsData.slice(0, 2).map((ch) => runBiquad(ch, hp));
  if (out.length === 2 && stereo && stereo.correlacao > 0.15 && stereo.larguraPct < 35) {
    const [l, r] = out;
    const nl = new Float32Array(l.length), nr = new Float32Array(r.length);
    for (let i = 0; i < l.length; i++) {
      const m = (l[i] + r[i]) / 2, s = ((l[i] - r[i]) / 2) * 1.06;
      nl[i] = m + s; nr[i] = m - s;
    }
    out = [nl, nr];
  }
  return out;
}

function limitLookahead(channelsData, sampleRate, ceilingDb = -1.0) {
  const ceiling = Math.pow(10, ceilingDb / 20);
  const frames = channelsData[0].length;
  const look = Math.max(32, Math.floor(sampleRate * 0.005)); // 5 ms
  // Pico futuro por frame (janela deslizante simples por blocos de lookahead).
  const peakAt = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let p = 0;
    for (const ch of channelsData) p = Math.max(p, Math.abs(ch[i]));
    peakAt[i] = p;
  }
  const futurePeak = new Float32Array(frames);
  const deque = [];
  for (let i = frames - 1; i >= 0; i--) {
    while (deque.length && peakAt[deque[deque.length - 1]] <= peakAt[i]) deque.pop();
    deque.push(i);
    while (deque.length && deque[0] > i + look) deque.shift();
    futurePeak[i] = peakAt[deque[0]];
  }
  const releaseCoef = Math.exp(-1 / (sampleRate * 0.09)); // ~90 ms
  const attackStep = 1 / look;
  let env = 1, maxReductionDb = 0;
  const out = channelsData.map(() => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    const desired = futurePeak[i] > ceiling ? ceiling / futurePeak[i] : 1;
    if (desired < env) env = Math.max(desired, env - attackStep);
    else env = desired + (env - desired) * releaseCoef;
    if (env < 1) maxReductionDb = Math.max(maxReductionDb, -20 * Math.log10(env));
    for (let ch = 0; ch < channelsData.length; ch++) {
      out[ch][i] = Math.max(-ceiling, Math.min(ceiling, channelsData[ch][i] * env));
    }
  }
  return { channelsData: out, reducaoMaxDb: Number(maxReductionDb.toFixed(1)) };
}

// Masteriza para o alvo de LUFS com limiter, iterando o ganho para compensar
// o que o limiter segurou — sem passar de +9 dB de ganho total nem esmagar:
// se a redução passar de 4 dB, aceita ficar um pouco abaixo do alvo.
export function masterTimbre(wav, targetLufs = -14) {
  const stereo = stereoProfile(wav.channelsData);
  const polished = polish(wav.channelsData, wav.sampleRate, stereo);
  const before = integratedLufs(polished, wav.sampleRate);
  let gainDb = Math.max(-12, Math.min(9, targetLufs - before));
  let result = null;
  for (let iter = 0; iter < 3; iter++) {
    const gain = Math.pow(10, gainDb / 20);
    const gained = polished.map((ch) => {
      const copy = new Float32Array(ch.length);
      for (let i = 0; i < ch.length; i++) copy[i] = ch[i] * gain;
      return copy;
    });
    result = limitLookahead(gained, wav.sampleRate, -1.0);
    const after = integratedLufs(result.channelsData, wav.sampleRate);
    result.lufsDepois = Number(after.toFixed(1));
    result.ganhoDb = Number(gainDb.toFixed(1));
    const diff = targetLufs - after;
    if (Math.abs(diff) <= 0.4 || result.reducaoMaxDb > 4 || gainDb >= 9) break;
    gainDb = Math.min(9, gainDb + diff);
  }
  // Fades suaves.
  const frames = result.channelsData[0].length;
  const fadeIn = Math.floor(wav.sampleRate * 0.01);
  const fadeOut = Math.floor(wav.sampleRate * 0.3);
  for (const ch of result.channelsData) {
    for (let i = 0; i < fadeIn && i < frames; i++) ch[i] *= i / fadeIn;
    for (let i = 0; i < fadeOut && i < frames; i++) ch[frames - 1 - i] *= i / fadeOut;
  }
  result.lufsAntes = Number(before.toFixed(1));
  result.truePeakDb = Number(truePeakDb(result.channelsData).toFixed(1));
  return result;
}

// --- MP3 leve ----------------------------------------------------------------
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
function resampleLinear(ch, from, to) {
  if (from === to) return ch;
  const n = Math.floor((ch.length * to) / from);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const pos = (i * from) / to;
    const i0 = Math.floor(pos), frac = pos - i0;
    out[i] = ch[i0] * (1 - frac) + (ch[Math.min(ch.length - 1, i0 + 1)] || 0) * frac;
  }
  return out;
}
export function encodeMp3(channelsData, sampleRate, kbps = 192) {
  const rate = MP3_RATES.includes(sampleRate) ? sampleRate : 44100;
  const chans = channelsData.slice(0, 2).map((ch) => resampleLinear(ch, sampleRate, rate));
  const frames = chans[0].length;
  const toInt16 = (ch) => {
    const out = new Int16Array(ch.length);
    for (let i = 0; i < ch.length; i++) {
      const s = Math.max(-1, Math.min(1, ch[i]));
      out[i] = Math.round(s < 0 ? s * 32768 : s * 32767);
    }
    return out;
  };
  const left = toInt16(chans[0]);
  const right = chans.length > 1 ? toInt16(chans[1]) : null;
  const encoder = new lamejs.Mp3Encoder(chans.length, rate, kbps);
  const parts = [];
  for (let i = 0; i < frames; i += 1152) {
    const data = right
      ? encoder.encodeBuffer(left.subarray(i, i + 1152), right.subarray(i, i + 1152))
      : encoder.encodeBuffer(left.subarray(i, i + 1152));
    if (data.length) parts.push(Buffer.from(data));
  }
  const end = encoder.flush();
  if (end.length) parts.push(Buffer.from(end));
  return Buffer.concat(parts);
}
