import React, { useEffect, useRef, useState } from "react";
import { AudioLines, Download, Loader2, Sparkles } from "lucide-react";
import { saveVaultSong } from "../services/songVault";


// Detecta o formato real pelos bytes iniciais (o servidor pode rotular errado).
function detectAudioMime(bytes: Uint8Array, fallback?: string): string {
  const head = String.fromCharCode(...bytes.slice(0, 4));
  if (head === "RIFF") return "audio/wav";
  if (head.startsWith("ID3") || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (head === "OggS") return "audio/ogg";
  if (head === "fLaC") return "audio/flac";
  return fallback && fallback.startsWith("audio/") ? fallback : "audio/wav";
}
function extensionFor(mime: string): string {
  return mime === "audio/mpeg" ? "mp3" : mime === "audio/ogg" ? "ogg" : mime === "audio/flac" ? "flac" : "wav";
}
// Normalização leve de pico (-1 dB) reencodando em WAV 16-bit, sem distorcer.
// Se qualquer etapa falhar, devolve o blob original.
async function normalizePeak(blob: Blob): Promise<Blob> {
  try {
    const ctx = new AudioContext();
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    let peak = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    }
    if (!peak || peak >= 0.89) { await ctx.close(); return blob; }
    const gain = 0.89 / peak;
    const channels = Math.min(2, buffer.numberOfChannels);
    const frames = buffer.length;
    const out = new DataView(new ArrayBuffer(44 + frames * channels * 2));
    const writeStr = (off: number, str: string) => { for (let i = 0; i < str.length; i++) out.setUint8(off + i, str.charCodeAt(i)); };
    writeStr(0, "RIFF"); out.setUint32(4, 36 + frames * channels * 2, true); writeStr(8, "WAVEfmt ");
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, channels, true);
    out.setUint32(24, buffer.sampleRate, true); out.setUint32(28, buffer.sampleRate * channels * 2, true);
    out.setUint16(32, channels * 2, true); out.setUint16(34, 16, true); writeStr(36, "data");
    out.setUint32(40, frames * channels * 2, true);
    let off = 44;
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i] * gain));
        out.setInt16(off, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true); off += 2;
      }
    }
    await ctx.close();
    return new Blob([out.buffer], { type: "audio/wav" });
  } catch { return blob; }
}


// Cache local de gerações (IndexedDB): mesma direção+letra+seed+duração
// reutiliza o áudio já gerado neste navegador, sem gastar fila/GPU de novo.
// Só é consultado quando a seed é explícita; seed aleatória é tomada nova.
async function generationCacheKey(material: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(material));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function cacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("sonora-generation-cache", 1);
    req.onupgradeneeded = () => { req.result.createObjectStore("songs"); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function cacheGet(key: string): Promise<any | null> {
  try {
    const db = await cacheDb();
    return await new Promise((resolve) => {
      const req = db.transaction("songs").objectStore("songs").get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}
async function cacheSet(key: string, value: any): Promise<void> {
  try {
    const db = await cacheDb();
    db.transaction("songs", "readwrite").objectStore("songs").put(value, key);
  } catch {}
}

const BR_PRESETS = [
  { name: "Sertanejo universitário", prompt: "sertanejo universitário brasileiro, violão de aço, sanfona, baixo marcado, refrão grudento para cantar junto, voz masculina forte e afinada, português brasileiro claro" },
  { name: "Forró / piseiro", prompt: "forró piseiro brasileiro dançante, sanfona, zabumba, triângulo e baixo eletrônico, andamento animado, voz nordestina expressiva, português brasileiro claro" },
  { name: "Pagode", prompt: "pagode romântico brasileiro, cavaquinho, tantã, pandeiro, coro no refrão, voz suave e emotiva, português brasileiro claro" },
  { name: "Bossa / MPB", prompt: "bossa nova e MPB acústica, violão de nylon com harmonia rica, piano suave, voz intimista, português brasileiro claro" },
  { name: "Funk carioca", prompt: "funk carioca brasileiro, beat tamborzão, grave pesado, refrão repetitivo e marcante, voz com atitude, português brasileiro claro" },
  { name: "Gospel / worship", prompt: "gospel worship brasileiro, piano, cordas, bateria crescente, coro no refrão, voz potente e emocionante, português brasileiro claro" },
  { name: "Trap BR", prompt: "trap brasileiro, 808 grave, hi-hats rápidos, piano melancólico, flow melódico autotune leve, português brasileiro claro" },
  { name: "Rock nacional", prompt: "rock nacional brasileiro, guitarras com drive, bateria seca, baixo pulsante, refrão de arena, voz rasgada, português brasileiro claro" },
];
const STRUCTURE_TAGS = ["[verse]", "[pre-chorus]", "[chorus]", "[bridge]", "[outro]"];
type ProductionInfo = {
  ficha?: any; masterizado?: boolean; ganhoMasterDb?: number; alvoLufs?: number; aviso?: string;
  reducaoLimiterDb?: number; lufsAntes?: number; lufsDepois?: number; truePeakDb?: number;
  formatoEntrega?: string; tamanhoKb?: number;
  analise?: { duracaoSegundos: number; lufsEstimado: number; picoDb: number; dinamicaDb: number; silencioPct: number; vozFaixaPct: number; nota: number; criterios: Record<string, number>; timbre?: number; perfilEspectral?: any; estereo?: any; picoVerdadeiroDb?: number; crestDb?: number };
};
type Take = { url: string; name: string; seed?: number; seconds: number; model: string; production?: ProductionInfo | null };
type HistoryItem = { at: string; prompt: string; seed?: number; duration: number; seconds: number; model: string };

type Mode = "clip" | "full";
type Engine = "ace" | "lyria";

export const RealAudioStudio: React.FC = () => {
  const [prompt, setPrompt] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [mode, setMode] = useState<Mode>("full");
  const [engine, setEngine] = useState<Engine>("ace");
  const [instrumental, setInstrumental] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [resultLyrics, setResultLyrics] = useState("");
  const [meta, setMeta] = useState("");
  const [duration, setDuration] = useState(90);
  const [seed, setSeed] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [jobStage, setJobStage] = useState("");
  const [downloadName, setDownloadName] = useState("sonora-musica.wav");
  const [takes, setTakes] = useState(2);
  const [productionMode, setProductionMode] = useState(true);
  const [production, setProduction] = useState<ProductionInfo | null>(null);
  const [results, setResults] = useState<Take[]>([]);
  const [loop, setLoop] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(() => { try { return JSON.parse(localStorage.getItem("sonora_history") || "[]"); } catch { return []; } });
  const startedRef = useRef(0);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [busy]);
  const stage = jobStage || (elapsed < 15 ? "Enviando o pedido ao motor de geração…" : elapsed < 90 ? "Na fila / gerando a música — a fila gratuita pode demorar alguns minutos." : "Ainda gerando. Se passar de ~5 minutos, tente de novo; fila gratuita cheia é a causa mais comum.");
  const [consent, setConsent] = useState(false);
  const [hfToken, setHfToken] = useState(() => { try { return localStorage.getItem("sonora_hf_token") || ""; } catch { return ""; } });
  const [accessCode, setAccessCode] = useState(() => { try { return localStorage.getItem("sonora_access_code") || ""; } catch { return ""; } });
  const [usedToday, setUsedToday] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("sonora_usage") || "{}");
      return raw.day === new Date().toISOString().slice(0, 7) ? Number(raw.count) || 0 : 0;
    } catch { return 0; }
  });
  const urlRef = useRef("");

  const generate = async () => {
    if (busy || !consent || (!prompt.trim() && !lyrics.trim())) return;
    for (let take = 0; take < takes; take++) {
      const ok = await generateOne(take);
      if (!ok) break;
    }
  };

  const generateOne = async (take: number): Promise<boolean> => {
    setBusy(true);
    setError("");
    setJobStage("");
    setElapsed(0);
    startedRef.current = Date.now();
    try {
      const requestBody = { prompt: prompt.trim(), lyrics: lyrics.trim(), mode, instrumental, production: productionMode && engine === "ace", durationSeconds: mode === "clip" ? 30 : duration, seed: seed.trim() ? Number(seed.trim()) + take : undefined, hfToken: hfToken.trim() || undefined, accessCode: accessCode.trim() || undefined };
      let data: any = null;
      // Cache local: seed explícita + mesmos parâmetros = mesma música.
      const cacheMaterial = engine === "ace" && requestBody.seed !== undefined
        ? JSON.stringify([requestBody.prompt, requestBody.lyrics, instrumental, requestBody.durationSeconds, requestBody.seed]) : "";
      const cacheKey = cacheMaterial ? await generationCacheKey(cacheMaterial) : "";
      if (cacheKey) {
        const cached = await cacheGet(cacheKey);
        if (cached?.audioBase64) { data = cached; setJobStage("Música recuperada do cache deste navegador (mesma seed e parâmetros)."); }
      }
      if (!data && engine === "ace") {
        // Fila com estados: cria o job e acompanha com polling + backoff.
        // No fallback gratuito o servidor responde já concluído; no motor
        // próprio (Modal/RunPod) responde "queued" e o estado é real.
        setJobStage("Enviando o pedido ao motor de geração…");
        const submitRes = await fetch("/api/music/jobs", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        }).catch(() => null);
        const submitted = await submitRes?.json().catch(() => null);
        if (!submitRes?.ok || !submitted) throw new Error(submitted?.error || "Não foi possível gerar o áudio real.");
        if (submitted.production?.ficha) setProduction(submitted.production);
        if (submitted.status === "done") {
          data = submitted.result;
          if (submitted.production) data = { ...data, production: submitted.production };
        } else if (submitted.jobToken) {
          try { localStorage.setItem("sonora_pending_job", submitted.jobToken); } catch {}
          const deadline = Date.now() + 290000;
          let waitMs = 3000;
          while (Date.now() < deadline) {
            setJobStage(submitted.status === "queued" ? "Na fila do motor de geração…" : "Gerando a música no motor próprio…");
            await new Promise((r) => setTimeout(r, waitMs));
            waitMs = Math.min(10000, Math.floor(waitMs * 1.4));
            const pollRes = await fetch(`/api/music/jobs?token=${encodeURIComponent(submitted.jobToken)}`).catch(() => null);
            const state = await pollRes?.json().catch(() => null);
            if (!state) continue;
            submitted.status = state.status;
            if (typeof state.progress === "number") setJobStage(`Gerando a música… ${Math.round(state.progress * 100)}%`);
            if (state.status === "done") { data = state.production ? { ...state.result, production: state.production } : state.result; break; }
            if (state.status === "error") throw new Error(state.error || "A geração falhou. Tente novamente.");
          }
          try { localStorage.removeItem("sonora_pending_job"); } catch {}
          if (!data) throw new Error("A geração passou de ~5 minutos e foi interrompida. Tente novamente — durações menores, como 60s, costumam voltar mais rápido.");
        } else {
          throw new Error(submitted.error || "Não foi possível gerar o áudio real.");
        }
        if (cacheKey && data?.audioBase64) await cacheSet(cacheKey, data);
      }
      if (!data) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 290000);
        let response: Response;
        try {
          response = await fetch("/api/music/generate-audio", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify(requestBody),
          });
        } catch (e: any) {
          throw new Error(e?.name === "AbortError" ? "A geração passou de ~5 minutos e foi interrompida. Tente novamente." : (e?.message || "Falha de rede ao gerar."));
        } finally { clearTimeout(timeout); }
        data = await response.json().catch(() => null);
        if (!response.ok || !data?.audioBase64) {
          throw new Error(data?.error || "Não foi possível gerar o áudio real.");
        }
      }
      if (!data?.audioBase64) throw new Error("Não foi possível gerar o áudio real.");
      const bytes = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
      const mime = detectAudioMime(bytes, data.mimeType);
      const rawBlob = new Blob([bytes], { type: mime });
      const blob = data.production?.masterizado ? rawBlob : await normalizePeak(rawBlob);
      setDownloadName(`sonora-musica.${extensionFor(blob.type || mime)}`);
      // Não revogar o URL anterior: a lista de tomadas continua usando ele.
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setAudioUrl(url);
      setResultLyrics(data.lyrics || "");
      if (data.production) setProduction(data.production);
      setMeta(`${data.model} · custo estimado US$ ${Number(data.estimatedCostUsd || 0).toFixed(2)}${data.seed !== undefined && data.seed !== null ? ` · seed ${data.seed} (reuse para repetir o resultado)` : ""} · gerado em ${Math.floor((Date.now() - startedRef.current) / 1000)}s`);
      try {
        await saveVaultSong({
          title: (prompt.trim() || "Música Sonora").slice(0, 60),
          prompt: prompt.trim(),
          lyrics: data.lyrics || lyrics.trim(),
          mimeType: mime,
          audioBase64: data.audioBase64,
        });
        window.dispatchEvent(new Event("sonora-song-saved"));
      } catch {}
      setUsedToday((prev) => {
        const next = prev + 1;
        try { localStorage.setItem("sonora_usage", JSON.stringify({ day: new Date().toISOString().slice(0, 7), count: next })); } catch {}
        return next;
      });
      setResults((prev) => [{ url, name: `sonora-musica.${extensionFor(blob.type || mime)}`, seed: data.seed, seconds: Math.floor((Date.now() - startedRef.current) / 1000), model: data.model, production: data.production || null }, ...prev].slice(0, 8));
      const item: HistoryItem = { at: new Date().toISOString(), prompt: prompt.trim(), seed: data.seed, duration: mode === "clip" ? 30 : duration, seconds: Math.floor((Date.now() - startedRef.current) / 1000), model: data.model };
      setHistory((prev) => { const next = [item, ...prev].slice(0, 30); try { localStorage.setItem("sonora_history", JSON.stringify(next)); } catch {} return next; });
      return true;
    } catch (err: any) {
      setError(err?.message || "Falha ao gerar áudio real.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-5 space-y-4">
      <header className="flex items-start gap-3">
        <AudioLines className="mt-1 text-emerald-300" size={22} />
        <div>
          <h3 className="font-bold text-lg">Produção profissional HENIZA · {engine === "ace" ? "ACE-Step 1.5 (grátis)" : "Lyria 3.5"}</h3>
          <p className="text-sm opacity-80">
            Nossa ferramenta de produção: ficha musical, arranjo humanizado, tomadas analisadas e masterização.
            O motor de geração é o ACE-Step, modelo aberto e gratuito; Lyria é opcional, com chave paga própria.
            A prévia sintetizada, mais abaixo, é só para testar arranjo.
          </p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {BR_PRESETS.map((preset) => (
          <button key={preset.name} type="button" onClick={() => setPrompt(preset.prompt)} className="rounded-full border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-400/10">{preset.name}</button>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        Direção da música
        <textarea
          className="mt-1 w-full rounded-xl bg-black/30 border border-white/10 p-3 min-h-20"
          placeholder="Ex.: sertanejo universitário animado, violão e sanfona, refrão grudento sobre recomeçar depois da queda, voz masculina forte"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
      </label>

      <label className="block text-sm font-semibold">
        Letra (opcional — se deixar vazio, o Sonora monta uma letra em português e a voz canta ela)
        <textarea
          className="mt-1 w-full rounded-xl bg-black/30 border border-white/10 p-3 min-h-28 font-mono text-sm"
          placeholder={"[verse]\n...\n[chorus]\n..."}
          value={lyrics}
          onChange={(e) => setLyrics(e.target.value)}
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {STRUCTURE_TAGS.map((tag) => (
          <button key={tag} type="button" onClick={() => setLyrics((prev) => `${prev}${prev && !prev.endsWith("\n") ? "\n" : ""}${tag}\n`)} className="rounded-full border border-white/15 px-3 py-1 text-xs hover:bg-white/10">{tag}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-white/15 overflow-hidden">
          <button type="button" onClick={() => setEngine("ace")} className={`px-4 py-2 text-sm ${engine === "ace" ? "bg-emerald-400 text-black font-bold" : ""}`}>
            ACE-Step · grátis
          </button>
          <button type="button" onClick={() => setEngine("lyria")} className={`px-4 py-2 text-sm ${engine === "lyria" ? "bg-emerald-400 text-black font-bold" : ""}`}>
            Lyria · chave própria
          </button>
        </div>
        <div className="flex rounded-full border border-white/15 overflow-hidden">
          <button type="button" onClick={() => setMode("clip")} className={`px-4 py-2 text-sm ${mode === "clip" ? "bg-emerald-400 text-black font-bold" : ""}`}>
            Clipe 30s
          </button>
          <button type="button" onClick={() => setMode("full")} className={`px-4 py-2 text-sm ${mode === "full" ? "bg-emerald-400 text-black font-bold" : ""}`}>
            Música completa
          </button>
        </div>
        {mode === "full" && (
          <label className="flex items-center gap-2 text-sm">
            Duração
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="rounded-full border border-white/15 bg-black/30 px-3 py-2">
              <option value={60}>60s (mais rápido)</option>
              <option value={90}>90s (recomendado)</option>
              <option value={120}>120s</option>
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm">
          Seed (opcional)
          <input value={seed} onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ""))} placeholder="aleatória" inputMode="numeric" className="w-28 rounded-full border border-white/15 bg-black/30 px-3 py-2" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          Tomadas
          <select value={takes} onChange={(e) => setTakes(Number(e.target.value))} className="rounded-full border border-white/15 bg-black/30 px-3 py-2">
            <option value={1}>1 tomada</option>
            <option value={2}>2 tomadas (escolher a melhor)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} />
          Só instrumental
        </label>
        <label className="flex items-center gap-2 text-sm" title="Ficha de produção, análise objetiva das tomadas e masterização para cerca de -14 LUFS">
          <input type="checkbox" checked={productionMode} onChange={(e) => setProductionMode(e.target.checked)} />
          Produção profissional
        </label>
        <button
          type="button"
          onClick={generate}
          disabled={busy || !consent || (!prompt.trim() && !lyrics.trim())}
          className="ml-auto flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 font-bold text-black disabled:opacity-40"
        >
          {busy ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {busy ? `Gerando… ${elapsed}s` : "Gerar música (áudio real)"}
        </button>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Declaro que a letra/melodia são originais ou tenho direitos sobre elas, que só clonarei vozes com consentimento do dono e que declararei o uso de IA ao publicar.</span>
      </label>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Usar meu token gratuito do Hugging Face (opcional, sem limite mensal)</summary>
        <input
          type="password"
          className="mt-2 w-full rounded-xl bg-black/30 border border-white/10 p-3 text-sm"
          placeholder="hf_... (fica salvo só neste navegador)"
          value={hfToken}
          onChange={(e) => { setHfToken(e.target.value); try { localStorage.setItem("sonora_hf_token", e.target.value); } catch {} }}
        />
      </details>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">Já paguei via Pix — tenho código de acesso</summary>
        <input
          type="text"
          className="mt-2 w-full rounded-xl bg-black/30 border border-white/10 p-3 text-sm"
          placeholder="Código recebido após o pagamento (fica salvo só neste navegador)"
          value={accessCode}
          onChange={(e) => { setAccessCode(e.target.value); try { localStorage.setItem("sonora_access_code", e.target.value); } catch {} }}
        />
      </details>
      <p className="text-xs opacity-70">Plano grátis: 3 músicas completas por mês · você usou {usedToday} neste mês neste navegador{hfToken.trim() ? " · token próprio ativo" : ""}.</p>
      {productionMode && (
        <div className="rounded-xl border border-emerald-400/30 bg-black/30 p-3 text-sm space-y-2">
          <p className="font-bold">Etapas da produção</p>
          <ol className="flex flex-wrap gap-2 text-xs">
            {["1 · Ficha de produção", "2 · Geração das tomadas", "3 · Análise objetiva", "4 · Master HENIZA (-14 LUFS + limiter)", "5 · Entrega MP3 leve"].map((etapa) => (
              <li key={etapa} className="rounded-full border border-emerald-400/40 px-3 py-1">{etapa}</li>
            ))}
          </ol>
          {production?.ficha && (
            <div className="grid gap-1 text-xs opacity-90 sm:grid-cols-2">
              <p><strong>Gênero:</strong> {production.ficha.genero} · {production.ficha.bpm} BPM · tom sugerido {production.ficha.tomSugerido}</p>
              <p><strong>Estrutura:</strong> {production.ficha.estrutura}</p>
              <p><strong>Dinâmica:</strong> {production.ficha.dinamica}</p>
              <p><strong>Voz:</strong> {production.ficha.voz}</p>
              <p><strong>Letra:</strong> {production.ficha.letra}</p>
              <p><strong>Masterização:</strong> {production.ficha.masterizacao}</p>
            </div>
          )}
          {production?.analise && (
            <p className="text-xs">
              <strong>Análise da última tomada: nota {production.analise.nota}/100</strong>
              {production.analise.timbre !== undefined ? ` · timbre ${production.analise.timbre}/100` : ""} · volume {production.analise.lufsEstimado} LUFS
              {production.masterizado ? ` · master HENIZA ${production.lufsAntes} → ${production.lufsDepois} LUFS (limiter ${production.reducaoLimiterDb} dB, pico ${production.truePeakDb} dBTP, ${production.formatoEntrega} · ${production.tamanhoKb} KB)` : " · sem masterização"}
              {" "}· dinâmica {production.analise.dinamicaDb} dB · silêncio {production.analise.silencioPct}% · faixa da voz {production.analise.vozFaixaPct}%
              {production.analise.perfilEspectral ? ` · graves ${production.analise.perfilEspectral.bandasPct.graves}% · presença ${production.analise.perfilEspectral.bandasPct.presenca}% · ar ${production.analise.perfilEspectral.bandasPct.ar}%` : ""}
              {production.aviso ? ` · ${production.aviso}` : ""}
            </p>
          )}
          <p className="text-xs opacity-70">A nota compara tomadas por critérios objetivos (voz, timbre, volume, dinâmica, silêncio e duração). Quem decide a melhor é o seu ouvido.</p>
        </div>
      )}
      {busy && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm" role="status">
          <p className="font-semibold">{stage}</p>
          <p className="opacity-80">Tempo decorrido: {elapsed}s. Não feche esta aba; o restante do estúdio continua utilizável.</p>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm">
          <p>{error}</p>
          <button type="button" onClick={generate} disabled={busy} className="mt-2 rounded-full bg-red-400 px-4 py-1.5 font-bold text-black disabled:opacity-40">Tentar novamente</button>
        </div>
      )}

      {audioUrl && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
          <audio controls loop={loop} src={audioUrl} className="w-full" />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="opacity-70">{meta}</span>
            <a href={audioUrl} download={downloadName} className="ml-auto flex items-center gap-2 font-semibold text-emerald-300">
              <Download size={16} /> Baixar áudio
            </a>
            <a
              href="https://www.tiktok.com/upload"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-bold text-black"
            >
              Publicar no TikTok
            </a>
            <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 font-bold">Instagram</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://sonora.heniza.com")}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 font-bold">Facebook</a>
            <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("Criei uma música no Sonora AI Studio 🎵")}&url=${encodeURIComponent("https://sonora.heniza.com")}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 font-bold">X</a>
            <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent("https://sonora.heniza.com")}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 font-bold">LinkedIn</a>
            <a href={`https://wa.me/?text=${encodeURIComponent("Criei uma música no Sonora AI Studio 🎵 https://sonora.heniza.com")}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-500 px-4 py-2 font-bold text-black">WhatsApp</a>

          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Repetir (loop)</label>
          <p className="text-xs opacity-70">Para TikTok e Instagram: baixe o áudio e envie o arquivo no app. Facebook, X, LinkedIn e WhatsApp abrem já com o link do Sonora para compartilhar.</p>
          {resultLyrics && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Letra gerada</summary>
              <pre className="mt-2 whitespace-pre-wrap text-sm opacity-90">{resultLyrics}</pre>
            </details>
          )}
        </div>
      )}
      {results.length > 1 && (
        <div className="space-y-2">
          <h4 className="font-bold">Tomadas geradas — ouça e escolha a melhor</h4>
          {results.map((take, i) => {
            const nota = take.production?.analise?.nota;
            const melhorNota = Math.max(...results.map((t) => t.production?.analise?.nota ?? -1));
            const recomendada = nota !== undefined && nota === melhorNota && results.length > 1;
            return (
            <div key={`${take.url}-${i}`} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${recomendada ? "border-emerald-400/60 bg-emerald-400/10" : "border-white/10 bg-black/30"}`}>
              <span className="text-sm font-semibold">Tomada {results.length - i}{take.seed !== undefined ? ` · seed ${take.seed}` : ""} · {take.seconds}s{nota !== undefined ? ` · nota ${nota}/100` : ""}{recomendada ? " · ★ recomendada pela análise" : ""}</span>
              <audio controls src={take.url} className="min-w-56 flex-1" />
              <a href={take.url} download={take.name} className="font-semibold text-emerald-300">Baixar</a>
              {take.seed !== undefined && <button type="button" onClick={() => setSeed(String(take.seed))} className="text-sm underline">Reusar seed</button>}
            </div>
            );
          })}
        </div>
      )}
      {history.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Histórico de gerações neste navegador ({history.length})</summary>
          <ul className="mt-2 space-y-1 text-xs opacity-80">
            {history.map((item, i) => (
              <li key={i}>{new Date(item.at).toLocaleString("pt-BR")} · {item.duration}s · {item.seconds}s de espera{item.seed !== undefined ? ` · seed ${item.seed}` : ""} · {item.prompt.slice(0, 80)}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
};
