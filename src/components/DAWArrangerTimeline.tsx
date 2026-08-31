import React, { useEffect, useRef, useState } from "react";
import { 
  Volume2, 
  VolumeX, 
  Sliders, 
  Disc, 
  Layers, 
  Mic2, 
  Drum, 
  Activity, 
  Radio, 
  Music2, 
  Sparkles,
  Zap,
  Play,
  RotateCcw,
  Repeat,
  Compass,
  Wand2,
  RefreshCw,
  Flame,
  Check
} from "lucide-react";
import { SongComposition, SongSection, TrackType } from "../types";
import { audioEngine } from "../services/audioEngine";

interface DAWArrangerTimelineProps {
  song: SongComposition;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  trackMutes: Record<TrackType, boolean>;
  trackSolos: Record<TrackType, boolean>;
  trackVolumes: Record<TrackType, number>;
  onToggleMute: (track: TrackType) => void;
  onToggleSolo: (track: TrackType) => void;
  onVolumeChange: (track: TrackType, val: number) => void;
  onReArrange?: (instructions: string, targetGenre?: string, targetBpm?: number, targetKey?: string) => Promise<void>;
  isReArranging?: boolean;
}

const TRACK_CONFIG: { id: TrackType; name: string; icon: any; color: string; bgAccent: string }[] = [
  { id: "vocals", name: "Vocais (Clone Vocal)", icon: Mic2, color: "text-rose-400 border-rose-500/40", bgAccent: "bg-rose-950/40" },
  { id: "drums", name: "Bateria & Percussão", icon: Drum, color: "text-amber-400 border-amber-500/40", bgAccent: "bg-amber-950/40" },
  { id: "bass", name: "Baixo & Sub Groove (Tuba/Bass)", icon: Activity, color: "text-emerald-400 border-emerald-500/40", bgAccent: "bg-emerald-950/40" },
  { id: "harmony", name: "Harmonia (Trompas/Violão/Sanfona)", icon: Music2, color: "text-sky-400 border-sky-500/40", bgAccent: "bg-sky-950/40" },
  { id: "lead", name: "Lead & Solos (Trompete/Trombone/Sax)", icon: Zap, color: "text-purple-400 border-purple-500/40", bgAccent: "bg-purple-950/40" },
  { id: "fx", name: "FX & Atmosfera", icon: Radio, color: "text-cyan-400 border-cyan-500/40", bgAccent: "bg-cyan-950/40" },
];

const SECTION_COLORS: Record<string, { bg: string; border: string; text: string; activeGlow: string }> = {
  intro: { bg: "bg-indigo-950/60", border: "border-indigo-500/50", text: "text-indigo-300", activeGlow: "ring-2 ring-indigo-400" },
  verse: { bg: "bg-blue-950/60", border: "border-blue-500/50", text: "text-blue-300", activeGlow: "ring-2 ring-blue-400" },
  pre_chorus: { bg: "bg-amber-950/60", border: "border-amber-500/50", text: "text-amber-300", activeGlow: "ring-2 ring-amber-400" },
  chorus: { bg: "bg-rose-950/70", border: "border-rose-500/70", text: "text-rose-200", activeGlow: "ring-2 ring-rose-400" },
  bridge: { bg: "bg-purple-950/60", border: "border-purple-500/50", text: "text-purple-300", activeGlow: "ring-2 ring-purple-400" },
  solo: { bg: "bg-emerald-950/60", border: "border-emerald-500/50", text: "text-emerald-300", activeGlow: "ring-2 ring-emerald-400" },
  outro: { bg: "bg-slate-900/80", border: "border-slate-700/60", text: "text-slate-300", activeGlow: "ring-2 ring-slate-400" },
};

export const DAWArrangerTimeline: React.FC<DAWArrangerTimelineProps> = ({
  song,
  currentTime,
  duration,
  isPlaying,
  onSeek,
  onTogglePlay,
  trackMutes,
  trackSolos,
  trackVolumes,
  onToggleMute,
  onToggleSolo,
  onVolumeChange,
  onReArrange,
  isReArranging,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [trackVuLevels, setTrackVuLevels] = useState<Record<TrackType, number>>({
    vocals: 0.1, drums: 0.1, bass: 0.1, harmony: 0.1, lead: 0.1, fx: 0.1
  });

  // Animated VU meters
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setTrackVuLevels({
          vocals: Math.random() * 0.75 + 0.2,
          drums: Math.random() * 0.85 + 0.15,
          bass: Math.random() * 0.8 + 0.2,
          harmony: Math.random() * 0.65 + 0.15,
          lead: Math.random() * 0.55 + 0.1,
          fx: Math.random() * 0.4 + 0.05,
        });
      }, 90);
    } else {
      setTrackVuLevels({ vocals: 0.02, drums: 0.02, bass: 0.02, harmony: 0.02, lead: 0.02, fx: 0.02 });
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Real-time Master Spectrum Analyzer on Top
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = audioEngine.getMasterAnalyser();
    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationFrameId = requestAnimationFrame(render);
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = isPlaying ? Math.floor(Math.random() * 40) + 10 : 2;
        }
      }

      const barWidth = width / bufferLength;
      for (let i = 0; i < bufferLength; i++) {
        const val = dataArray[i];
        const percent = val / 255;
        const barHeight = Math.max(2, percent * height);

        const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
        gradient.addColorStop(0, "#38bdf8");
        gradient.addColorStop(0.5, "#6366f1");
        gradient.addColorStop(1, "#ec4899");

        ctx.fillStyle = gradient;
        ctx.fillRect(i * barWidth, height - barHeight, barWidth - 1, barHeight);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying]);

  const bpm = song.bpm || 120;
  const secondsPerBeat = 60 / bpm;
  const secondsPerBar = secondsPerBeat * 4;
  const totalBars = song.sections.reduce((acc, s) => acc + (s.barsCount || 8), 0) || 48;
  const effectiveDuration = duration || (totalBars * secondsPerBar);
  const progressPercent = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  // Determine active section based on current time
  let elapsedBars = 0;
  let activeSectionIdx = 0;
  for (let i = 0; i < song.sections.length; i++) {
    const sec = song.sections[i];
    const secStart = elapsedBars * secondsPerBar;
    const secEnd = secStart + (sec.barsCount || 8) * secondsPerBar;
    if (currentTime >= secStart && currentTime < secEnd) {
      activeSectionIdx = i;
      break;
    }
    elapsedBars += (sec.barsCount || 8);
  }

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * effectiveDuration);
  };

  const handleJumpToSection = (secIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    let startBar = 0;
    for (let i = 0; i < secIdx; i++) {
      startBar += (song.sections[i].barsCount || 8);
    }
    onSeek(startBar * secondsPerBar);
  };

  const handleResetAllMutes = () => {
    TRACK_CONFIG.forEach(t => {
      if (trackMutes[t.id]) onToggleMute(t.id);
      if (trackSolos[t.id]) onToggleSolo(t.id);
    });
  };

  return (
    <div id="daw_arranger_container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-col gap-4">
      
      {/* DAW Top Info Bar & Spectrum Visualizer */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
            <Layers className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Timeline de Arranjo Multi-Pistas (DAW 48kHz / 24-bit)
            </h3>
            <p className="text-xs text-slate-400">
              Estrutura harmônica em tempo real com 6 stems independentes sintetizados e mixados.
            </p>
          </div>
        </div>

        {/* Real-time Spectrum Scope */}
        <div className="w-full sm:w-64 h-10 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex flex-col justify-end p-1 relative shadow-inner">
          <canvas ref={canvasRef} width={256} height={36} className="w-full h-full" />
          <div className="absolute top-1 left-2 text-[9px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "bg-emerald-400 animate-ping" : "bg-slate-600"}`}></span>
            Master Spectrum FFT
          </div>
        </div>
      </div>

      {/* Arrangement Sections Navigation Header */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Seções da Canção:</span>
            <span className="text-sky-400 font-mono text-[10px]">
              Seção Ativa: [{song.sections[activeSectionIdx]?.name || "Intro"}]
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleResetAllMutes}
              className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer"
              title="Resetar todos Mutes e Solos"
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              <span>Resetar M/S</span>
            </button>
            <span className="text-slate-500 font-mono text-[10px] hidden sm:inline">Clique em uma seção para saltar</span>
          </div>
        </div>

        {/* Section Blocks Bar */}
        <div 
          id="section_blocks_timeline"
          onClick={handleTimelineClick}
          className="relative h-12 w-full bg-slate-950 rounded-xl border border-slate-800 flex overflow-hidden cursor-pointer select-none group"
        >
          {song.sections.map((sec: SongSection, idx: number) => {
            const widthPct = ((sec.barsCount || 8) / totalBars) * 100;
            const style = SECTION_COLORS[sec.type] || SECTION_COLORS["verse"];
            const isCurrentSec = idx === activeSectionIdx;

            return (
              <div
                key={sec.id || idx}
                onClick={(e) => handleJumpToSection(idx, e)}
                style={{ width: `${widthPct}%` }}
                className={`h-full border-r ${style.border} ${style.bg} px-2 py-1 flex flex-col justify-between transition-all hover:brightness-125 relative group/sec ${
                  isCurrentSec ? "brightness-125 shadow-inner" : ""
                }`}
                title={`Clique para ir para ${sec.name} (${sec.barsCount} compassos) - Acordes: ${sec.chords.join(", ")}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold truncate ${style.text}`}>
                    {sec.name}
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 opacity-80">
                    {sec.barsCount}b
                  </span>
                </div>
                <div className="text-[9px] font-mono text-slate-300 truncate opacity-90">
                  {sec.chords.slice(0, 3).join(" • ")}
                </div>
                {isCurrentSec && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-sky-400 animate-pulse" />
                )}
              </div>
            );
          })}

          {/* Interactive Playhead Needle */}
          <div
            style={{ left: `${progressPercent}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-rose-500 shadow-md shadow-rose-500/80 z-20 pointer-events-none transition-all duration-75"
          >
            <div className="w-2.5 h-2.5 bg-rose-500 rotate-45 -translate-x-[4px] -translate-y-1 rounded-xs" />
          </div>
        </div>
      </div>

      {/* Multi-Track DAW Lanes */}
      <div className="flex flex-col gap-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5">
        {TRACK_CONFIG.map((track) => {
          const isMuted = trackMutes[track.id];
          const isSolo = trackSolos[track.id];
          const volume = trackVolumes[track.id];
          const vuLevel = isMuted ? 0 : (trackVuLevels[track.id] || 0.1);
          const Icon = track.icon;

          return (
            <div
              key={track.id}
              id={`track_lane_${track.id}`}
              className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border transition-all ${
                isMuted
                  ? "bg-slate-950/40 border-slate-800/40 opacity-50"
                  : isSolo
                  ? "bg-amber-950/30 border-amber-500/50 shadow-inner"
                  : `${track.bgAccent} ${track.color.split(" ")[1] || "border-slate-800"}`
              }`}
            >
              {/* Track Left Controls (Header) */}
              <div className="flex items-center justify-between sm:w-64 gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  {/* Dynamic mini VU Bar */}
                  <div className="w-1.5 h-8 bg-slate-900 rounded-full overflow-hidden flex flex-col justify-end p-0.5 border border-slate-800 shrink-0">
                    <div 
                      style={{ height: `${Math.min(100, vuLevel * 100)}%` }}
                      className={`w-full rounded-full transition-all duration-75 ${
                        vuLevel > 0.8 ? "bg-rose-500" : vuLevel > 0.5 ? "bg-amber-400" : "bg-emerald-400"
                      }`}
                    />
                  </div>

                  <div className={`p-1.5 rounded-lg bg-slate-900 border border-slate-800 ${track.color.split(" ")[0]}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-white block truncate">
                      {track.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Stems 48k/24b • Vol {Math.round(volume * 100)}%
                    </span>
                  </div>
                </div>

                {/* Solo / Mute Buttons & Fader */}
                <div className="flex items-center gap-1.5">
                  <button
                    id={`btn_solo_${track.id}`}
                    onClick={() => onToggleSolo(track.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${
                      isSolo
                        ? "bg-amber-400 text-slate-950 shadow-sm"
                        : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                    }`}
                    title="Solo Track"
                  >
                    S
                  </button>

                  <button
                    id={`btn_mute_${track.id}`}
                    onClick={() => onToggleMute(track.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${
                      isMuted
                        ? "bg-rose-500 text-white shadow-sm"
                        : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                    }`}
                    title="Mute Track"
                  >
                    M
                  </button>

                  <input
                    id={`fader_${track.id}`}
                    type="range"
                    min="0"
                    max="1.2"
                    step="0.05"
                    value={volume}
                    onChange={(e) => onVolumeChange(track.id, parseFloat(e.target.value))}
                    className="w-16 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
                    title={`Volume: ${Math.round(volume * 100)}%`}
                  />
                </div>
              </div>

              {/* Track Waveform / MIDI Pattern Lane */}
              <div 
                onClick={handleTimelineClick}
                className="flex-1 h-10 bg-slate-950/80 rounded-lg border border-slate-800/80 relative flex overflow-hidden cursor-pointer group/lane"
              >
                {song.sections.map((sec: SongSection, idx: number) => {
                  const widthPct = ((sec.barsCount || 8) / totalBars) * 100;
                  const isActive = !sec.activeTracks || sec.activeTracks.includes(track.id);

                  return (
                    <div
                      key={idx}
                      style={{ width: `${widthPct}%` }}
                      className={`h-full border-r border-slate-800/60 relative flex items-center justify-center ${
                        isActive ? "opacity-100" : "opacity-20"
                      }`}
                    >
                      {isActive && (
                        <div className="w-full px-1 flex items-center justify-around h-full">
                          {/* Procedural MIDI / Audio clip bars representation */}
                          {Array.from({ length: Math.min(12, sec.barsCount * 2) }).map((_, barIdx) => {
                            const barHeight = Math.max(
                              15,
                              Math.sin(barIdx * 0.8 + idx) * 35 * sec.energyLevel + 20
                            );
                            return (
                              <div
                                key={barIdx}
                                style={{ height: `${barHeight}%` }}
                                className={`w-1 rounded-xs transition-all ${
                                  track.id === "vocals"
                                    ? "bg-rose-500/70"
                                    : track.id === "drums"
                                    ? "bg-amber-500/70"
                                    : track.id === "bass"
                                    ? "bg-emerald-500/70"
                                    : "bg-sky-500/70"
                                }`}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Cursor Needle */}
                <div
                  style={{ left: `${progressPercent}%` }}
                  className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10 pointer-events-none"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* PAINEL MAESTRO GEMINI • ARRANJADOR PROFISSIONAL EM 1-CLIQUE */}
      {/* ======================================================== */}
      <div className="mt-2 bg-gradient-to-r from-emerald-950/70 via-slate-950 to-purple-950/50 border border-emerald-800/60 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-emerald-900/50 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-200 flex items-center gap-1.5 uppercase tracking-wider">
                Maestro Gemini • Direção & Re-Arranjo Musical Profissional
              </h4>
              <p className="text-[11px] text-slate-400">
                Transforme a harmonia, instrumentos (metais, trompas, sanfona, cordas), andamento e dinâmica da canção.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/70">
            AI Arranger Engine Active
          </span>
        </div>

        {/* Quick Arranjo Presets */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            {
              name: "Nipe de Metais & Sopros",
              desc: "Trompetes, Trombones, Trompas & Tuba",
              inst: "Adicione arranjo completo de metais com trompete solo na intro e refrão, trombones de suporte harmônico, trompas aveludadas e linha de tuba no baixo.",
              genre: "Pop Brass Big Band"
            },
            {
              name: "Bossa & MPB Acústica",
              desc: "Violão João Gilberto, Baixo Melódico",
              inst: "Crie arranjo intimista de Bossa Nova com violão de nylon sincopado, acordes com 7ª e 9ª maiores, baixo acústico aveludado e percussão de vassourinha.",
              genre: "Bossa Nova"
            },
            {
              name: "Forró & Piseiro",
              desc: "Sanfona 120 Baixos, Zabumba & Triângulo",
              inst: "Re-arranje com sanfona nordestina marcante nos contra-tempos, zabumba pesada, triângulo cintilante e baixo sintetizado dançante.",
              genre: "Forró Piseiro"
            },
            {
              name: "Pop & Synthwave Épico",
              desc: "Bateria 4-on-Floor, Leads & Pads",
              inst: "Crie um arranjo pop moderno com batida 4-on-the-floor, sintetizadores lead brilhantes, transições com white noise e climax explosivo no refrão.",
              genre: "Pop Moderno"
            },
            {
              name: "Jazz Fusion & Rhodes",
              desc: "Rhodes Vintage, Sax Tenor & Grooves",
              inst: "Arranjo sofisticado com piano Rhodes vintage, frases melódicas de sax tenor, harmonia com tensões e baixo funk/groove articulado.",
              genre: "Jazz Fusion"
            },
          ].map((preset, idx) => (
            <button
              key={idx}
              disabled={isReArranging}
              onClick={() => onReArrange && onReArrange(preset.inst, preset.genre)}
              className="flex flex-col text-left p-2.5 rounded-lg bg-slate-900/90 hover:bg-emerald-950/60 border border-slate-800 hover:border-emerald-500/50 transition-all group disabled:opacity-50"
            >
              <span className="text-[11px] font-bold text-emerald-300 group-hover:text-emerald-200 flex items-center justify-between">
                {preset.name}
                <Wand2 className="w-3 h-3 opacity-60 group-hover:opacity-100" />
              </span>
              <span className="text-[9px] text-slate-400 mt-0.5 line-clamp-1">
                {preset.desc}
              </span>
            </button>
          ))}
        </div>

        {/* Custom Maestro Re-Arranger Form */}
        <div className="flex flex-col sm:flex-row gap-2 items-center">
          <input
            id="custom_maestro_rearrange_input"
            type="text"
            placeholder="Instrução customizada para o Maestro (ex: Adicione solo de trombone na ponte e final grandioso com trompas)..."
            className="flex-1 w-full bg-slate-950/90 border border-slate-700/80 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && onReArrange && e.currentTarget.value.trim()) {
                onReArrange(e.currentTarget.value.trim());
                e.currentTarget.value = "";
              }
            }}
          />
          <button
            disabled={isReArranging}
            onClick={() => {
              const input = document.getElementById("custom_maestro_rearrange_input") as HTMLInputElement;
              if (input && input.value.trim() && onReArrange) {
                onReArrange(input.value.trim());
                input.value = "";
              }
            }}
            className="w-full sm:w-auto px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-md shrink-0 disabled:opacity-50"
          >
            {isReArranging ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Re-Arranjando com Gemini...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                <span>Aplicar Re-Arranjo</span>
              </>
            )}
          </button>
        </div>
      </div>

    </div>
  );
};
