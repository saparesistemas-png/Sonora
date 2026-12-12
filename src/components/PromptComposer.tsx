import React, { useState } from "react";
import { 
  Sparkles, 
  Wand2, 
  Mic2, 
  Music2, 
  FileText,
  RefreshCw, 
  Check
} from "lucide-react";
import { VoiceProfile, SongInstrumentsSelection } from "../types";

interface PromptComposerProps {
  onCompose: (params: {
    prompt: string;
    voiceProfile: VoiceProfile;
    genreHint?: string;
    tempoHint?: number;
    keyHint?: string;
    moodHint?: string;
    instrumentsSelection?: SongInstrumentsSelection;
  }) => Promise<void>;
  voiceProfiles: VoiceProfile[];
  activeVoice: VoiceProfile;
  onSelectVoice: (voice: VoiceProfile) => void;
  isComposing: boolean;
  onInstrumentsChange?: (instruments: SongInstrumentsSelection) => void;
}

const POPULAR_STYLES = [
  { id: "sertanejo", name: "Sertanejo Universitário", bpm: 128, key: "G" },
  { id: "bossa_nova", name: "Bossa Nova & MPB", bpm: 84, key: "Dm7" },
  { id: "forro", name: "Forró & Piseiro", bpm: 138, key: "Am" },
  { id: "trap", name: "Trap & Hip-Hop", bpm: 140, key: "Fm" },
  { id: "pagode", name: "Samba & Pagode", bpm: 104, key: "Dm" },
  { id: "pop", name: "Pop Acústico", bpm: 116, key: "C" },
  { id: "funk", name: "Funk Brasileiro", bpm: 130, key: "Em" },
  { id: "rock", name: "Rock / Indie", bpm: 124, key: "E" },
  { id: "gospel", name: "Gospel / Worship", bpm: 72, key: "G" },
  { id: "custom", name: "Outro estilo...", bpm: 120, key: "C" }
];

export const PromptComposer: React.FC<PromptComposerProps> = ({
  onCompose,
  voiceProfiles,
  activeVoice,
  onSelectVoice,
  isComposing,
}) => {
  const [lyricsOrTheme, setLyricsOrTheme] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("Sertanejo Universitário");
  const [customStyleInput, setCustomStyleInput] = useState("");
  const [progressStage, setProgressStage] = useState("");

  const effectiveStyle = selectedStyle === "Outro estilo..." && customStyleInput.trim() 
    ? customStyleInput.trim() 
    : selectedStyle;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lyricsOrTheme.trim() || isComposing) return;

    setProgressStage("Montando a estrutura da prévia de arranjo...");
    const stages = [
      "Escrevendo arranjo harmônico e métrica da letra...",
      `Aplicando o timbre de referência ${activeVoice.name}...`,
      "Preparando a prévia sintetizada..."
    ];

    let step = 0;
    const interval = setInterval(() => {
      if (step < stages.length) {
        setProgressStage(stages[step]);
        step++;
      }
    }, 1500);

    try {
      const fullPrompt = `Estilo: ${effectiveStyle}. Letra/Tema: ${lyricsOrTheme.trim()}. Voz: ${activeVoice.name}.`;
      await onCompose({
        prompt: fullPrompt,
        voiceProfile: activeVoice,
        genreHint: effectiveStyle,
      });
    } finally {
      clearInterval(interval);
      setProgressStage("");
    }
  };

  const handleSuggestLyrics = () => {
    const suggestions = [
      "Escreva uma canção sobre um reencontro inesperado numa noite de chuva no centro da cidade, refrão marcante e emocionante.",
      "Crie uma letra romântica e animada sobre dançar agarradinho até o sol raiar no fim de semana.",
      "Uma canção acústica sobre superação, sonhos que se realizam e a estrada da vida.",
      "Letra de amor com versos poéticos, citando o mar, o vento e a saudade de quem está longe."
    ];
    const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
    setLyricsOrTheme(pick);
  };

  return (
    <div id="prompt_composer_clean" className="bg-[#050f0b]/95 border-2 border-emerald-600/40 rounded-3xl p-5 sm:p-8 shadow-[0_10px_35px_rgba(16,185,129,0.15)] relative overflow-hidden">
      
      {/* Background glow suave */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <form onSubmit={handleSubmit} className="relative z-10 flex flex-col gap-6">
        
        {/* Título simples e direto */}
        <div className="flex items-center justify-between pb-2 border-b border-emerald-950/80">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-emerald-400" />
              <span>Prévia de Arranjo Sintetizada</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Prévia instrumental gerada no navegador, sem canto. A música final cantada é gerada pelo motor de áudio real, acima.
            </p>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CAMPO 1: LETRA OU TEMA */}
        {/* ======================================================== */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="input_music_lyrics" className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>1. Letra ou Tema da Música</span>
            </label>
            <button
              type="button"
              onClick={handleSuggestLyrics}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-600/40 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              ✨ Sugerir Tema
            </button>
          </div>

          <textarea
            id="input_music_lyrics"
            rows={4}
            value={lyricsOrTheme}
            onChange={(e) => setLyricsOrTheme(e.target.value)}
            placeholder="Cole aqui a sua letra pronta (com estrofes e refrão) OU descreva sobre o que você quer que a música fale..."
            className="w-full bg-[#030806] border-2 border-emerald-900/80 focus:border-emerald-400 rounded-2xl p-4 text-sm sm:text-base text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all resize-none shadow-inner"
          />
        </div>

        {/* ======================================================== */}
        {/* CAMPO 2 & 3 EM GRID: ESTILO MUSICAL E VOZ */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* CAMPO 2: ESTILO */}
          <div className="space-y-2">
            <label htmlFor="select_music_style" className="text-sm font-bold text-white flex items-center gap-2">
              <Music2 className="w-4 h-4 text-indigo-400" />
              <span>2. Estilo Musical</span>
            </label>

            <select
              id="select_music_style"
              value={selectedStyle}
              onChange={(e) => setSelectedStyle(e.target.value)}
              className="w-full bg-[#030806] border-2 border-emerald-900/80 focus:border-indigo-400 rounded-2xl p-3.5 text-sm sm:text-base text-white font-medium focus:outline-none cursor-pointer"
            >
              {POPULAR_STYLES.map((st) => (
                <option key={st.id} value={st.name} className="bg-[#050f0b] text-white">
                  {st.name}
                </option>
              ))}
            </select>

            {selectedStyle === "Outro estilo..." && (
              <input
                type="text"
                value={customStyleInput}
                onChange={(e) => setCustomStyleInput(e.target.value)}
                placeholder="Ex: Reggae Jamaicano, Lo-Fi Chill, MPB com Violoncelo..."
                className="w-full bg-[#030806] border border-indigo-500/50 rounded-xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none mt-2"
              />
            )}
          </div>

          {/* CAMPO 3: VOZ */}
          <div className="space-y-2">
            <label htmlFor="select_music_voice" className="text-sm font-bold text-white flex items-center gap-2">
              <Mic2 className="w-4 h-4 text-emerald-400" />
              <span>3. Timbre de referência (prévia)</span>
            </label>

            <select
              id="select_music_voice"
              value={activeVoice.id}
              onChange={(e) => {
                const found = voiceProfiles.find((v) => v.id === e.target.value);
                if (found) onSelectVoice(found);
              }}
              className="w-full bg-[#030806] border-2 border-emerald-900/80 focus:border-emerald-400 rounded-2xl p-3.5 text-sm sm:text-base text-emerald-300 font-medium focus:outline-none cursor-pointer"
            >
              {voiceProfiles.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#050f0b] text-white">
                  {v.name} {v.isCustomUserVoice ? "⭐ (Minha Voz Clonada)" : `(${v.gender === "female" ? "Feminina" : "Masculina"})`}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Notificação de progresso da IA */}
        {isComposing && progressStage && (
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-sm animate-pulse">
            <RefreshCw className="w-5 h-5 animate-spin text-emerald-400 shrink-0" />
            <span className="font-semibold">{progressStage}</span>
          </div>
        )}

        {/* ======================================================== */}
        {/* BOTÃO PRINCIPAL: CRIAR MÚSICA */}
        {/* ======================================================== */}
        <button
          id="btn_submit_create_song"
          type="submit"
          disabled={!lyricsOrTheme.trim() || isComposing}
          className={`w-full py-4 rounded-2xl font-extrabold text-base sm:text-lg flex items-center justify-center gap-3 shadow-xl transition-all duration-200 active:scale-98 cursor-pointer ${
            isComposing || !lyricsOrTheme.trim()
              ? "bg-slate-900 text-slate-500 cursor-not-allowed border border-slate-800"
              : "bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 shadow-[0_0_30px_rgba(34,197,94,0.5)] ring-4 ring-emerald-400/30"
          }`}
        >
          {isComposing ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin text-slate-950" />
              <span>Gerando prévia...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-5 h-5" />
              <span>Gerar Prévia de Arranjo</span>
            </>
          )}
        </button>

      </form>
    </div>
  );
};
