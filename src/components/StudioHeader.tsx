import React, { useState } from "react";
import { 
  Play, 
  Pause, 
  Square, 
  Mic2, 
  Sparkles,
  Music,
  SlidersHorizontal,
  FileText,
  Radio,
  Share2,
  ChevronDown,
  Download,
  Smartphone,
  Volume2,
  VolumeX,
  Tag,
  Sliders
} from "lucide-react";
import { SongComposition, VoiceProfile, MasterSettings } from "../types";
import { HenizaLogo } from "./HenizaLogo";

export interface StudioHeaderProps {
  song: SongComposition | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  activeTab: "hub" | "composer" | "voice" | "daw" | "mixer" | "lyrics" | "distribute" | "vault";
  activeVoice: VoiceProfile;
  masterVolume?: number;
  masterPreset?: MasterSettings["preset"];
  onPlayToggle: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onTabChange: (tab: "hub" | "composer" | "voice" | "daw" | "mixer" | "lyrics" | "distribute" | "vault") => void;
  onToggleMasterMute?: () => void;
  onOpenExportModal?: () => void;
  onOpenApkModal?: () => void;
  onOpenProjectSettings?: () => void;
  onOpenComparisonModal?: () => void;
  onMasterVolumeChange?: (vol: number) => void;
  onMasterPresetChange?: (preset: MasterSettings["preset"]) => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  song,
  isPlaying,
  currentTime,
  duration,
  activeTab,
  activeVoice,
  masterVolume = 1.0,
  onPlayToggle,
  onStop,
  onSeek,
  onTabChange,
  onToggleMasterMute,
  onOpenExportModal,
  onOpenApkModal,
  onOpenProjectSettings,
}) => {
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const [showMoreMenu, setShowMoreMenu] = useState(false);

  return (
    <header id="studio_header" className="bg-[#030706]/95 border-b border-emerald-950/80 sticky top-0 z-40 px-3 sm:px-6 py-2.5 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        
        {/* Logo & Song Info */}
        <div className="flex items-center gap-3">
          <button 
            type="button" 
            onClick={() => onTabChange("hub")}
            className="cursor-pointer hover:opacity-90 transition-opacity"
            title="Voltar para a Área Principal Despoluída"
          >
            <HenizaLogo size="sm" showSlogan={false} showWordmark={true} />
          </button>

          {song && (
            <div className="hidden md:flex items-center gap-2 border-l border-emerald-900/60 pl-3">
              <span className="text-xs font-semibold text-slate-200 truncate max-w-[180px]">
                {song.id3Metadata?.title || song.title}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/40">
                {song.id3Metadata?.genre || song.genre}
              </span>
              {onOpenProjectSettings && (
                <button
                  type="button"
                  onClick={onOpenProjectSettings}
                  className="px-2 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/40 text-[10px] font-bold text-indigo-300 flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                  title="Editar Metadados ID3, Álbum, Ano e Capa da Faixa"
                >
                  <Tag className="w-3 h-3 text-indigo-400" />
                  <span>ID3</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 3 BOTÕES PRINCIPAIS: CLONAR VOZ, CRIAR MÚSICA & PLAY */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* 1. BOTÃO PRINCIPAL: CLONAR VOZ */}
          <button
            id="btn_header_clonar_voz"
            type="button"
            onClick={() => onTabChange(activeTab === "voice" ? "hub" : "voice")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-95 cursor-pointer shadow-md ${
              activeTab === "voice"
                ? "bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(52,211,153,0.6)] ring-2 ring-emerald-300"
                : "bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/60 text-emerald-300 hover:text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
            }`}
            title="Gravar ou clonar voz com IA"
          >
            <Mic2 className={`w-4 h-4 ${activeTab === "voice" ? "text-slate-950" : "text-emerald-400"}`} />
            <span>Clonar Voz</span>
            {activeVoice?.isCustomUserVoice && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#22c55e]" />
            )}
          </button>

          {/* 2. BOTÃO PRINCIPAL: CRIAR MÚSICA */}
          <button
            id="btn_header_criar_musica"
            type="button"
            onClick={() => onTabChange(activeTab === "composer" ? "hub" : "composer")}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-95 cursor-pointer shadow-md ${
              activeTab === "composer"
                ? "bg-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.6)] ring-2 ring-indigo-300"
                : "bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/60 text-indigo-300 hover:text-indigo-200 shadow-[0_0_10px_rgba(99,102,241,0.2)]"
            }`}
            title="Criar nova música com IA e ritmos brasileiros"
          >
            <Sparkles className={`w-4 h-4 ${activeTab === "composer" ? "text-white" : "text-indigo-400"}`} />
            <span>Criar Música</span>
          </button>

          {/* 3. BOTÃO PRINCIPAL: PLAY / PAUSAR & CONTROLES */}
          <div className="flex items-center gap-1.5 bg-[#06140e] border border-emerald-900/80 p-1 rounded-2xl shadow-inner">
            <button
              id="btn_header_play"
              type="button"
              onClick={onPlayToggle}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl font-bold text-xs sm:text-sm transition-all active:scale-95 cursor-pointer shadow-lg ${
                isPlaying
                  ? "bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_15px_rgba(251,191,36,0.6)]"
                  : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_18px_rgba(34,197,94,0.6)]"
              }`}
              title={isPlaying ? "Pausar Reprodução [Espaço]" : "Dar Play na Música [Espaço]"}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-slate-950" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
                  <span>Play</span>
                </>
              )}
            </button>

            {/* Quick Stop Button */}
            <button
              id="btn_header_stop"
              type="button"
              onClick={onStop}
              className="p-1.5 rounded-xl text-slate-400 hover:text-emerald-300 hover:bg-emerald-950/80 transition-colors cursor-pointer"
              title="Parar Reprodução [S]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>

            {/* Quick Master Mute Button */}
            {onToggleMasterMute && (
              <button
                id="btn_header_mute"
                type="button"
                onClick={onToggleMasterMute}
                className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                  masterVolume === 0
                    ? "text-rose-400 bg-rose-950/60 hover:bg-rose-900/80"
                    : "text-slate-400 hover:text-emerald-300 hover:bg-emerald-950/80"
                }`}
                title={masterVolume === 0 ? "Desmutar Áudio [M]" : "Mutar Geral [M]"}
              >
                {masterVolume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {/* Time Indicator */}
            <span className="text-xs font-mono font-bold text-emerald-400 px-2 hidden sm:inline">
              {formatTime(currentTime)} / {formatTime(duration || 154)}
            </span>
          </div>

          {/* Menu Dropdown opcional e discreto para quem quiser ferramentas extras */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className="p-2 rounded-xl bg-[#06140e] hover:bg-emerald-950 border border-emerald-900/60 text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
              title="Mais opções de estúdio"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${showMoreMenu ? "rotate-180" : ""}`} />
            </button>

            {showMoreMenu && (
              <div 
                className="absolute right-0 top-full mt-2 w-52 bg-[#05110c] border border-emerald-800/80 rounded-xl p-1.5 shadow-2xl z-50 flex flex-col gap-1 text-xs"
                onClick={() => setShowMoreMenu(false)}
              >
                <button
                  type="button"
                  onClick={() => onTabChange("hub")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-emerald-300 hover:bg-emerald-950/80 font-bold text-left cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tela Limpa (3 Botões)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("daw")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ver Arranjo DAW</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("mixer")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mesa de Mixagem</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("lyrics")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-400" />
                  <span>Letra & Cifras</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("distribute")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-teal-400" />
                  <span>Distribuição & Direitos</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange("vault")}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 text-purple-400" />
                  <span>Cofre de Músicas</span>
                </button>
                {onOpenProjectSettings && (
                  <button
                    type="button"
                    onClick={onOpenProjectSettings}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-indigo-300 hover:bg-indigo-950/80 hover:text-indigo-200 text-left cursor-pointer border-t border-emerald-950 pt-1.5 font-semibold"
                  >
                    <Tag className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Metadados ID3 & Capa</span>
                  </button>
                )}
                {onOpenExportModal && (
                  <button
                    type="button"
                    onClick={onOpenExportModal}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-emerald-950/80 hover:text-emerald-300 text-left cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Exportar Áudio 24-bit</span>
                  </button>
                )}
                {onOpenApkModal && (
                  <button
                    type="button"
                    onClick={onOpenApkModal}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-emerald-300 hover:bg-emerald-900/60 font-semibold text-left cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Gerar APK Android</span>
                  </button>
                )}
              </div>
            )}
          </div>

        </div>

      </div>
    </header>
  );
};
