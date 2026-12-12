import React, { useRef, useState } from "react";
import { AudioLines, Download, Loader2, Sparkles } from "lucide-react";
import { saveVaultSong } from "../services/songVault";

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
    setBusy(true);
    setError("");
    try {
      const response = await fetch(engine === "ace" ? "/api/music/generate-ace" : "/api/music/generate-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), lyrics: lyrics.trim(), mode, instrumental, durationSeconds: mode === "clip" ? 30 : 150, hfToken: hfToken.trim() || undefined, accessCode: accessCode.trim() || undefined }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.audioBase64) {
        throw new Error(data?.error || "Não foi possível gerar o áudio real.");
      }
      const bytes = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: data.mimeType || "audio/mpeg" });
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setAudioUrl(url);
      setResultLyrics(data.lyrics || "");
      setMeta(`${data.model} · custo estimado US$ ${Number(data.estimatedCostUsd || 0).toFixed(2)}`);
      try {
        await saveVaultSong({
          title: (prompt.trim() || "Música Sonora").slice(0, 60),
          prompt: prompt.trim(),
          lyrics: data.lyrics || lyrics.trim(),
          mimeType: data.mimeType || "audio/wav",
          audioBase64: data.audioBase64,
        });
        window.dispatchEvent(new Event("sonora-song-saved"));
      } catch {}
      const next = usedToday + 1;
      setUsedToday(next);
      try { localStorage.setItem("sonora_usage", JSON.stringify({ day: new Date().toISOString().slice(0, 7), count: next })); } catch {}
    } catch (err: any) {
      setError(err?.message || "Falha ao gerar áudio real.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-5 space-y-4">
      <header className="flex items-start gap-3">
        <AudioLines className="mt-1 text-emerald-300" size={22} />
        <div>
          <h3 className="font-bold text-lg">Motor de áudio real · {engine === "ace" ? "ACE-Step 1.5 (grátis)" : "Lyria 3.5"}</h3>
          <p className="text-sm opacity-80">
            Música completa cantada de verdade — não é a prévia sintetizada do estúdio.
            ACE-Step é modelo aberto e gratuito; Lyria é opcional, com chave paga própria.
          </p>
        </div>
      </header>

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
        Letra (opcional — se deixar vazio, a IA escreve em português)
        <textarea
          className="mt-1 w-full rounded-xl bg-black/30 border border-white/10 p-3 min-h-28 font-mono text-sm"
          placeholder={"[Verso]\n...\n[Refrão]\n..."}
          value={lyrics}
          onChange={(e) => setLyrics(e.target.value)}
        />
      </label>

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
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} />
          Só instrumental
        </label>
        <button
          type="button"
          onClick={generate}
          disabled={busy || !consent || (!prompt.trim() && !lyrics.trim())}
          className="ml-auto flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 font-bold text-black disabled:opacity-40"
        >
          {busy ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {busy ? "Gerando áudio real…" : "Gerar áudio real"}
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
      {error && <p className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm">{error}</p>}

      {audioUrl && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
          <audio controls src={audioUrl} className="w-full" />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="opacity-70">{meta}</span>
            <a href={audioUrl} download="sonora-musica" className="ml-auto flex items-center gap-2 font-semibold text-emerald-300">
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
          <p className="text-xs opacity-70">Para TikTok e Instagram: baixe o áudio e envie o arquivo no app. Facebook, X, LinkedIn e WhatsApp abrem já com o link do Sonora para compartilhar.</p>
          {resultLyrics && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold">Letra gerada</summary>
              <pre className="mt-2 whitespace-pre-wrap text-sm opacity-90">{resultLyrics}</pre>
            </details>
          )}
        </div>
      )}
    </section>
  );
};
