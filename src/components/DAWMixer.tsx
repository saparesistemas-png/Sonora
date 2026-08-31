import React, { useEffect, useState, useRef, useCallback } from "react";
import { 
  SlidersHorizontal, 
  Volume2, 
  VolumeX, 
  Disc, 
  Sparkles, 
  Layers, 
  Radio, 
  Activity, 
  Mic2, 
  Drum, 
  Music2, 
  Zap, 
  ShieldCheck,
  RotateCcw,
  Power,
  Waves
} from "lucide-react";
import { TrackType, MasterSettings, MasterEQBand } from "../types";
import { audioEngine } from "../services/audioEngine";

interface DAWMixerProps {
  trackMutes: Record<TrackType, boolean>;
  trackSolos: Record<TrackType, boolean>;
  trackVolumes: Record<TrackType, number>;
  trackPans: Record<TrackType, number>;
  masterVolume: number;
  masterPreset: MasterSettings["preset"];
  isPlaying: boolean;
  onToggleMute: (track: TrackType) => void;
  onToggleSolo: (track: TrackType) => void;
  onVolumeChange: (track: TrackType, val: number) => void;
  onPanChange: (track: TrackType, val: number) => void;
  onMasterVolumeChange: (val: number) => void;
  onMasterPresetChange: (preset: MasterSettings["preset"]) => void;
  onOpenExportModal: () => void;
}

const CHANNELS: { id: TrackType; name: string; icon: any; color: string; defaultColor: string }[] = [
  { id: "vocals", name: "Vocais", icon: Mic2, color: "text-rose-400 border-rose-500/50", defaultColor: "bg-rose-500" },
  { id: "drums", name: "Bateria", icon: Drum, color: "text-amber-400 border-amber-500/50", defaultColor: "bg-amber-500" },
  { id: "bass", name: "Baixo", icon: Activity, color: "text-emerald-400 border-emerald-500/50", defaultColor: "bg-emerald-500" },
  { id: "harmony", name: "Harmonia", icon: Music2, color: "text-sky-400 border-sky-500/50", defaultColor: "bg-sky-500" },
  { id: "lead", name: "Lead/Solo", icon: Zap, color: "text-purple-400 border-purple-500/50", defaultColor: "bg-purple-500" },
  { id: "fx", name: "FX/Amb", icon: Radio, color: "text-cyan-400 border-cyan-500/50", defaultColor: "bg-cyan-500" },
];

const BAND_COLORS = [
  { text: "text-emerald-400", bg: "bg-emerald-500", border: "border-emerald-500/50", fill: "rgba(16, 185, 129, 0.2)", glow: "shadow-emerald-500/30" },
  { text: "text-cyan-400", bg: "bg-cyan-500", border: "border-cyan-500/50", fill: "rgba(6, 182, 212, 0.2)", glow: "shadow-cyan-500/30" },
  { text: "text-indigo-400", bg: "bg-indigo-500", border: "border-indigo-500/50", fill: "rgba(99, 102, 241, 0.2)", glow: "shadow-indigo-500/30" },
  { text: "text-pink-400", bg: "bg-pink-500", border: "border-pink-500/50", fill: "rgba(236, 72, 153, 0.2)", glow: "shadow-pink-500/30" },
  { text: "text-amber-400", bg: "bg-amber-500", border: "border-amber-500/50", fill: "rgba(245, 158, 11, 0.2)", glow: "shadow-amber-500/30" },
];

// Helper to convert Hz to X coordinate (20Hz to 20000Hz logarithmic scale)
function freqToX(freq: number, width: number): number {
  const minLog = Math.log10(20);
  const maxLog = Math.log10(20000);
  const valLog = Math.log10(Math.max(20, Math.min(20000, freq)));
  return ((valLog - minLog) / (maxLog - minLog)) * width;
}

// Helper to convert X coordinate back to Hz
function xToFreq(x: number, width: number): number {
  const minLog = Math.log10(20);
  const maxLog = Math.log10(20000);
  const ratio = Math.max(0, Math.min(1, x / width));
  return Math.round(Math.pow(10, minLog + ratio * (maxLog - minLog)));
}

// Helper to convert Gain in dB (-12 to +12) to Y coordinate
function gainToY(gain: number, height: number): number {
  const maxDb = 12;
  const minDb = -12;
  const clamped = Math.max(minDb, Math.min(maxDb, gain));
  return height / 2 - (clamped / maxDb) * (height / 2 - 12);
}

// Helper to convert Y coordinate back to Gain in dB
function yToGain(y: number, height: number): number {
  const maxDb = 12;
  const center = height / 2;
  const offset = center - y;
  const gain = (offset / (height / 2 - 12)) * maxDb;
  return Math.max(-12, Math.min(12, Math.round(gain * 10) / 10));
}

// Format Hz string
function formatHz(freq: number): string {
  if (freq >= 1000) {
    return `${(freq / 1000).toFixed(1).replace(".0", "")} kHz`;
  }
  return `${Math.round(freq)} Hz`;
}

export const DAWMixer: React.FC<DAWMixerProps> = ({
  trackMutes,
  trackSolos,
  trackVolumes,
  trackPans,
  masterVolume,
  masterPreset,
  isPlaying,
  onToggleMute,
  onToggleSolo,
  onVolumeChange,
  onPanChange,
  onMasterVolumeChange,
  onMasterPresetChange,
  onOpenExportModal,
}) => {
  // Channel EQ & FX state
  const [eqLow, setEqLow] = useState<Record<TrackType, number>>({
    vocals: 0, drums: 2, bass: 3, harmony: -1, lead: 0, fx: 0
  });
  const [eqMid, setEqMid] = useState<Record<TrackType, number>>({
    vocals: 1.5, drums: 0, bass: -2, harmony: 1, lead: 2, fx: 0
  });
  const [eqHigh, setEqHigh] = useState<Record<TrackType, number>>({
    vocals: 2.5, drums: 1.5, bass: -4, harmony: 2, lead: 1.5, fx: 2
  });

  const [reverbSends, setReverbSends] = useState<Record<TrackType, number>>({
    vocals: 0.35, drums: 0.15, bass: 0.05, harmony: 0.25, lead: 0.4, fx: 0.6
  });

  const [vuLevels, setVuLevels] = useState<Record<TrackType, number>>({
    vocals: 0.1, drums: 0.1, bass: 0.1, harmony: 0.1, lead: 0.1, fx: 0.1
  });

  // --- 5-BAND MASTER PARAMETRIC EQUALIZER STATE ---
  const [masterBands, setMasterBands] = useState<MasterEQBand[]>([
    { id: 0, name: "Sub / Low Shelf", type: "lowshelf", freq: 80, gain: 0, q: 0.71, bypassed: false },
    { id: 1, name: "Low-Mid (Corpo)", type: "peaking", freq: 280, gain: 0, q: 1.2, bypassed: false },
    { id: 2, name: "Mid (Clareza)", type: "peaking", freq: 1000, gain: 0, q: 1.0, bypassed: false },
    { id: 3, name: "High-Mid (Presença)", type: "peaking", freq: 4500, gain: 0, q: 1.2, bypassed: false },
    { id: 4, name: "Air / High Shelf", type: "highshelf", freq: 12000, gain: 0, q: 0.71, bypassed: false },
  ]);
  const [globalEqBypass, setGlobalEqBypass] = useState(false);
  const [selectedEqPreset, setSelectedEqPreset] = useState<string>("flat");
  const [activeDraggingBand, setActiveDraggingBand] = useState<number | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Sync initial EQ bands from audioEngine if already configured
  useEffect(() => {
    const existing = audioEngine.getMasterEQBands();
    if (existing && existing.length === 5) {
      setMasterBands([...existing]);
    }
  }, []);

  // Animated VU meters when playing
  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setVuLevels({
          vocals: Math.random() * 0.7 + 0.2,
          drums: Math.random() * 0.8 + 0.15,
          bass: Math.random() * 0.75 + 0.2,
          harmony: Math.random() * 0.6 + 0.15,
          lead: Math.random() * 0.5 + 0.1,
          fx: Math.random() * 0.4 + 0.05,
        });
      }, 80);
    } else {
      setVuLevels({ vocals: 0.02, drums: 0.02, bass: 0.02, harmony: 0.02, lead: 0.02, fx: 0.02 });
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  // Channel EQ handlers
  const handleEqChange = (track: TrackType, band: "low" | "mid" | "high", val: number) => {
    if (band === "low") {
      setEqLow(prev => ({ ...prev, [track]: val }));
      audioEngine.setTrackEQ(track, "low", val);
    } else if (band === "mid") {
      setEqMid(prev => ({ ...prev, [track]: val }));
      audioEngine.setTrackEQ(track, "mid", val);
    } else {
      setEqHigh(prev => ({ ...prev, [track]: val }));
      audioEngine.setTrackEQ(track, "high", val);
    }
  };

  const handleReverbChange = (track: TrackType, val: number) => {
    setReverbSends(prev => ({ ...prev, [track]: val }));
    audioEngine.setTrackSend(track, "reverb", val);
  };

  // --- MASTER 5-BAND EQUALIZER CONTROLS ---
  const handleMasterBandChange = (
    bandIndex: number,
    updates: Partial<MasterEQBand>
  ) => {
    setMasterBands(prev => {
      const updated = prev.map((b, idx) => {
        if (idx !== bandIndex) return b;
        return { ...b, ...updates };
      });
      const target = updated[bandIndex];
      audioEngine.setMasterEQBand(
        bandIndex,
        globalEqBypass ? 0 : target.gain,
        target.freq,
        target.q,
        globalEqBypass || target.bypassed
      );
      return updated;
    });
  };

  const handleApplyEqPreset = (presetKey: any) => {
    setSelectedEqPreset(presetKey);
    audioEngine.setMasterEQPreset(presetKey);
    const updated = audioEngine.getMasterEQBands();
    setMasterBands([...updated]);
  };

  const handleToggleGlobalBypass = () => {
    const nextBypass = !globalEqBypass;
    setGlobalEqBypass(nextBypass);
    masterBands.forEach((band, idx) => {
      audioEngine.setMasterEQBand(
        idx,
        nextBypass ? 0 : band.gain,
        band.freq,
        band.q,
        nextBypass || band.bypassed
      );
    });
  };

  const handleResetMasterEQ = () => {
    handleApplyEqPreset("flat");
    setGlobalEqBypass(false);
  };

  // Interactive node dragging on SVG curve
  const handleSvgPointerDown = (bandIdx: number, e: React.PointerEvent) => {
    e.preventDefault();
    setActiveDraggingBand(bandIdx);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent) => {
    if (activeDraggingBand === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newFreq = xToFreq(x, rect.width);
    const newGain = yToGain(y, rect.height);

    // Limit freq ranges per band to preserve logical separation
    const ranges: [number, number][] = [
      [20, 250],
      [100, 1200],
      [400, 4000],
      [1500, 10000],
      [5000, 20000]
    ];
    const [minF, maxF] = ranges[activeDraggingBand];
    const clampedFreq = Math.max(minF, Math.min(maxF, newFreq));

    handleMasterBandChange(activeDraggingBand, {
      freq: clampedFreq,
      gain: newGain
    });
  };

  const handleSvgPointerUp = (e: React.PointerEvent) => {
    if (activeDraggingBand !== null) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (err) {}
      setActiveDraggingBand(null);
    }
  };

  // Calculate composite curve SVG Path points
  const calculateCurvePath = (width: number, height: number): string => {
    const pointsCount = 120;
    const pathCoords: { x: number; y: number }[] = [];

    for (let i = 0; i <= pointsCount; i++) {
      const x = (i / pointsCount) * width;
      const f = xToFreq(x, width);

      let totalGainDb = 0;
      if (!globalEqBypass) {
        masterBands.forEach((band) => {
          if (band.bypassed) return;
          const g = band.gain;
          const f0 = band.freq;
          const q = Math.max(0.2, band.q);

          if (band.type === "lowshelf") {
            const ratio = f / f0;
            const factor = 1 / (1 + Math.pow(ratio, 2));
            totalGainDb += g * factor;
          } else if (band.type === "highshelf") {
            const ratio = f / f0;
            const factor = Math.pow(ratio, 2) / (1 + Math.pow(ratio, 2));
            totalGainDb += g * factor;
          } else {
            // Peaking / Bell filter approximation
            const logRatio = Math.log2(f / f0);
            const factor = Math.exp(-0.5 * Math.pow(logRatio * q * 1.5, 2));
            totalGainDb += g * factor;
          }
        });
      }

      const y = gainToY(totalGainDb, height);
      pathCoords.push({ x, y });
    }

    if (pathCoords.length === 0) return "";
    let d = `M ${pathCoords[0].x.toFixed(1)} ${pathCoords[0].y.toFixed(1)}`;
    for (let i = 1; i < pathCoords.length; i++) {
      d += ` L ${pathCoords[i].x.toFixed(1)} ${pathCoords[i].y.toFixed(1)}`;
    }
    return d;
  };

  const svgWidth = 800;
  const svgHeight = 160;
  const curvePath = calculateCurvePath(svgWidth, svgHeight);
  const closedFillPath = `${curvePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;

  return (
    <div id="daw_mixer_console" className="bg-[#050b14]/95 border-2 border-slate-800 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col gap-6">
      
      {/* ======================================================== */}
      {/* 1. MIXER HEADER */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-950/80 border border-indigo-500/40 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              Console de Mixagem & Masterização DAW
            </h3>
            <p className="text-xs text-slate-400">
              Controle avançado de stems, faders com medição True Peak e Equalizador Paramétrico de 5 Bandas.
            </p>
          </div>
        </div>

        {/* Master Preset & Export */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-400 font-semibold text-[10px] uppercase">Alvo LUFS:</span>
            <select
              id="select_master_preset"
              value={masterPreset}
              onChange={(e) => onMasterPresetChange(e.target.value as any)}
              className="bg-transparent text-indigo-400 font-bold focus:outline-none cursor-pointer text-xs"
            >
              <option value="streaming_14" className="bg-slate-900 text-white">Streaming (-14 LUFS Spotify/Apple)</option>
              <option value="club_9" className="bg-slate-900 text-white">Club & Bass Heavy (-9 LUFS)</option>
              <option value="tape_warmth" className="bg-slate-900 text-white">Calor de Fita Analógica</option>
              <option value="radio_hit" className="bg-slate-900 text-white">Radio Ready Punch (-10 LUFS)</option>
            </select>
          </div>

          <button
            onClick={onOpenExportModal}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all cursor-pointer"
          >
            Exportar Master 24-bit
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. EQUALIZADOR PARAMÉTRICO DE 5 BANDAS DA MASTERIZAÇÃO */}
      {/* ======================================================== */}
      <div id="master_parametric_eq_module" className="bg-slate-950/90 border-2 border-indigo-500/40 rounded-2xl p-4 sm:p-5 shadow-[0_4px_25px_rgba(99,102,241,0.15)] flex flex-col gap-4">
        
        {/* EQ Header & Presets */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-indigo-950/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-indigo-900/40 border border-indigo-500/50 text-indigo-300">
              <Waves className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-extrabold text-white">
                  Equalizador Paramétrico de Masterização (5 Bandas)
                </h4>
                {globalEqBypass && (
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/40 px-2 py-0.5 rounded-md">
                    EQ Bypassed
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Arraste os pontos no gráfico ou ajuste ganho, frequência e largura (Q) para esculpir o timbre final.
              </p>
            </div>
          </div>

          {/* Quick EQ Presets & Actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">Curvas Prontas:</span>
            {[
              { id: "flat", name: "Flat" },
              { id: "sub_air", name: "Sub & Air" },
              { id: "vocal_clarity", name: "Clareza Vocal" },
              { id: "warm_analog", name: "Calor Vintage" },
              { id: "punchy_rock", name: "Rock Punch" },
              { id: "bright_pop", name: "Pop Brilhante" }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleApplyEqPreset(p.id)}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  selectedEqPreset === p.id && !globalEqBypass
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                    : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700"
                }`}
              >
                {p.name}
              </button>
            ))}

            <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

            <button
              type="button"
              onClick={handleToggleGlobalBypass}
              title="Ativar/Desativar EQ Geral"
              className={`p-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                globalEqBypass
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/50 hover:bg-rose-500/30"
                  : "bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30"
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span className="text-[10px]">{globalEqBypass ? "BYPASS" : "LIGADO"}</span>
            </button>

            <button
              type="button"
              onClick={handleResetMasterEQ}
              title="Resetar Equalizador para Flat"
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* --- INTERACTIVE FREQUENCY RESPONSE DISPLAY (SVG) --- */}
        <div className="relative w-full h-44 bg-[#03060c] rounded-xl border border-slate-800 overflow-hidden shadow-inner select-none">
          
          {/* Background Grid & Spectrum Simulation */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full cursor-crosshair"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="eqFillGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                <stop offset="60%" stopColor="#6366f1" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines - Frequency (Logarithmic) */}
            {[30, 60, 120, 250, 500, 1000, 2000, 5000, 10000, 16000].map((f) => {
              const x = freqToX(f, svgWidth);
              return (
                <g key={`grid_f_${f}`}>
                  <line x1={x} y1={0} x2={x} y2={svgHeight} stroke="#1e293b" strokeWidth="1" strokeDasharray="3,3" />
                  <text x={x + 3} y={svgHeight - 6} fill="#475569" fontSize="9" fontFamily="monospace">
                    {formatHz(f)}
                  </text>
                </g>
              );
            })}

            {/* Grid Lines - dB Gain */}
            {[-12, -6, 0, 6, 12].map((db) => {
              const y = gainToY(db, svgHeight);
              return (
                <g key={`grid_db_${db}`}>
                  <line
                    x1={0}
                    y1={y}
                    x2={svgWidth}
                    y2={y}
                    stroke={db === 0 ? "#475569" : "#1e293b"}
                    strokeWidth={db === 0 ? "1.5" : "1"}
                  />
                  <text x={8} y={y - 3} fill={db === 0 ? "#94a3b8" : "#475569"} fontSize="8" fontFamily="monospace">
                    {db > 0 ? `+${db}` : db} dB
                  </text>
                </g>
              );
            })}

            {/* Simulated Live Spectrum Bars when playing */}
            {isPlaying && (
              <g opacity="0.25">
                {Array.from({ length: 48 }).map((_, i) => {
                  const x = (i / 48) * svgWidth;
                  const barH = (Math.sin(i * 0.4 + Date.now() * 0.005) * 0.4 + 0.5) * (Math.random() * 40 + 20);
                  return (
                    <rect
                      key={`spec_${i}`}
                      x={x}
                      y={svgHeight - barH}
                      width={svgWidth / 56}
                      height={barH}
                      fill="#38bdf8"
                      rx="2"
                    />
                  );
                })}
              </g>
            )}

            {/* Composite Frequency Response Filled Area */}
            <path d={closedFillPath} fill="url(#eqFillGradient)" />

            {/* Main Composite Curve Glow & Line */}
            <path
              d={curvePath}
              fill="none"
              stroke="#818cf8"
              strokeWidth="3.5"
              strokeLinecap="round"
              className="drop-shadow-[0_0_12px_rgba(99,102,241,0.8)]"
            />

            {/* 5 Interactive Band Draggable Nodes */}
            {masterBands.map((band, idx) => {
              const nodeX = freqToX(band.freq, svgWidth);
              const nodeY = gainToY(band.bypassed || globalEqBypass ? 0 : band.gain, svgHeight);
              const colorInfo = BAND_COLORS[idx];
              const isSelected = activeDraggingBand === idx;

              return (
                <g
                  key={`band_node_${band.id}`}
                  className="cursor-grab active:cursor-grabbing transition-transform hover:scale-125"
                  onPointerDown={(e) => handleSvgPointerDown(idx, e)}
                >
                  {/* Outer Pulsing Aura when dragging */}
                  {isSelected && (
                    <circle
                      cx={nodeX}
                      cy={nodeY}
                      r="16"
                      fill={colorInfo.fill}
                      className="animate-ping opacity-75"
                    />
                  )}

                  {/* Outer Ring */}
                  <circle
                    cx={nodeX}
                    cy={nodeY}
                    r="10"
                    fill="#050b14"
                    stroke={isSelected ? "#ffffff" : colorInfo.border.replace("border-", "#").split("/")[0]}
                    strokeWidth={isSelected ? "3" : "2"}
                  />

                  {/* Inner Colored Dot */}
                  <circle
                    cx={nodeX}
                    cy={nodeY}
                    r="5"
                    fill={band.bypassed || globalEqBypass ? "#64748b" : colorInfo.fill.replace("0.2", "1")}
                  />

                  {/* Band Number Marker */}
                  <text
                    x={nodeX}
                    y={nodeY - 14}
                    fill={isSelected ? "#ffffff" : "#94a3b8"}
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    B{idx + 1} ({formatHz(band.freq)})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* --- 5 BAND PARAMETER STRIPS --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {masterBands.map((band, idx) => {
            const colorInfo = BAND_COLORS[idx];
            const isBandBypassed = band.bypassed || globalEqBypass;

            return (
              <div
                key={`eq_band_ctrl_${band.id}`}
                className={`bg-slate-900/90 rounded-xl border p-3 flex flex-col gap-2.5 transition-all ${
                  isBandBypassed
                    ? "border-slate-800 opacity-60"
                    : activeDraggingBand === idx
                    ? `${colorInfo.border} shadow-lg ${colorInfo.glow} bg-slate-900`
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                {/* Band Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${colorInfo.bg}`} />
                    <span className={`text-xs font-bold ${colorInfo.text}`}>
                      B{idx + 1}: {band.name.split(" ")[0]}
                    </span>
                  </div>

                  {/* Individual Band Bypass Toggle */}
                  <button
                    type="button"
                    onClick={() => handleMasterBandChange(idx, { bypassed: !band.bypassed })}
                    title={band.bypassed ? "Ativar banda" : "Bypassar banda"}
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                      band.bypassed
                        ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    }`}
                  >
                    {band.bypassed ? "OFF" : "ON"}
                  </button>
                </div>

                {/* 1. GAIN (dB) */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Ganho:</span>
                    <span className={`font-mono font-bold ${band.gain > 0 ? "text-emerald-400" : band.gain < 0 ? "text-rose-400" : "text-slate-300"}`}>
                      {band.gain > 0 ? `+${band.gain.toFixed(1)}` : band.gain.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-12"
                    max="12"
                    step="0.5"
                    value={band.gain}
                    disabled={isBandBypassed}
                    onChange={(e) => handleMasterBandChange(idx, { gain: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                  />
                </div>

                {/* 2. FREQUENCY (Hz / kHz) */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Freq:</span>
                    <span className="font-mono font-bold text-sky-300">
                      {formatHz(band.freq)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={idx === 0 ? "20" : idx === 1 ? "100" : idx === 2 ? "400" : idx === 3 ? "1500" : "5000"}
                    max={idx === 0 ? "250" : idx === 1 ? "1200" : idx === 2 ? "4000" : idx === 3 ? "10000" : "20000"}
                    step={idx <= 1 ? "5" : idx === 2 ? "20" : "100"}
                    value={band.freq}
                    disabled={isBandBypassed}
                    onChange={(e) => handleMasterBandChange(idx, { freq: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
                  />
                </div>

                {/* 3. Q-FACTOR / LARGURA */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Q (Largura):</span>
                    <span className="font-mono font-bold text-amber-300">
                      {band.q.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="4.5"
                    step="0.1"
                    value={band.q}
                    disabled={isBandBypassed}
                    onChange={(e) => handleMasterBandChange(idx, { q: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                </div>

              </div>
            );
          })}
        </div>

      </div>

      {/* ======================================================== */}
      {/* 3. CHANNEL STRIPS DOS STEMS E MASTER BUS */}
      {/* ======================================================== */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
          <span>Stems Individuais (Canais de Áudio)</span>
          <span>Faders de Volume & Medição VU</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 overflow-x-auto pb-2">
          {CHANNELS.map((ch) => {
            const isMuted = trackMutes[ch.id];
            const isSolo = trackSolos[ch.id];
            const volume = trackVolumes[ch.id];
            const pan = trackPans[ch.id] || 0;
            const vu = isMuted ? 0 : vuLevels[ch.id] * volume;
            const Icon = ch.icon;

            return (
              <div
                key={ch.id}
                id={`channel_strip_${ch.id}`}
                className={`bg-slate-950 rounded-2xl border p-3 flex flex-col items-center gap-3 transition-all ${
                  isMuted
                    ? "border-slate-800/40 opacity-50"
                    : isSolo
                    ? "border-amber-500/80 shadow-lg shadow-amber-500/10"
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                {/* Channel Label Header */}
                <div className="flex items-center gap-1.5 w-full justify-between border-b border-slate-900 pb-2">
                  <div className="flex items-center gap-1.5">
                    <div className={`p-1 rounded-md bg-slate-900 ${ch.color.split(" ")[0]}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-white truncate max-w-[65px]">
                      {ch.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {volume > 1 ? `+${Math.round((volume - 1) * 6)}dB` : `${Math.round((volume - 1) * 18)}dB`}
                  </span>
                </div>

                {/* 3-Band Mini EQ */}
                <div className="w-full flex flex-col gap-1.5 bg-slate-900/80 p-2 rounded-xl border border-slate-800/60 text-[10px]">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>HI (4k)</span>
                    <input
                      type="range"
                      min="-8"
                      max="8"
                      step="1"
                      value={eqHigh[ch.id]}
                      onChange={(e) => handleEqChange(ch.id, "high", parseFloat(e.target.value))}
                      className="w-14 h-1 bg-slate-800 rounded accent-sky-400 cursor-pointer"
                      title={`High: ${eqHigh[ch.id]} dB`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>MID (1k)</span>
                    <input
                      type="range"
                      min="-8"
                      max="8"
                      step="1"
                      value={eqMid[ch.id]}
                      onChange={(e) => handleEqChange(ch.id, "mid", parseFloat(e.target.value))}
                      className="w-14 h-1 bg-slate-800 rounded accent-indigo-400 cursor-pointer"
                      title={`Mid: ${eqMid[ch.id]} dB`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>LOW (200)</span>
                    <input
                      type="range"
                      min="-8"
                      max="8"
                      step="1"
                      value={eqLow[ch.id]}
                      onChange={(e) => handleEqChange(ch.id, "low", parseFloat(e.target.value))}
                      className="w-14 h-1 bg-slate-800 rounded accent-emerald-400 cursor-pointer"
                      title={`Low: ${eqLow[ch.id]} dB`}
                    />
                  </div>
                </div>

                {/* Pan & Reverb Aux Send */}
                <div className="w-full grid grid-cols-2 gap-1.5 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800/50 text-[9px] text-center">
                  <div>
                    <span className="text-slate-400 block mb-0.5 font-semibold">PAN</span>
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.1"
                      value={pan}
                      onChange={(e) => onPanChange(ch.id, parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-800 rounded accent-amber-400 cursor-pointer"
                      title={`Pan: ${pan < 0 ? `L ${Math.abs(Math.round(pan*100))}` : pan > 0 ? `R ${Math.round(pan*100)}` : 'Center'}`}
                    />
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5 font-semibold">VERB</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={reverbSends[ch.id]}
                      onChange={(e) => handleReverbChange(ch.id, parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-800 rounded accent-purple-400 cursor-pointer"
                      title={`Reverb Send: ${Math.round(reverbSends[ch.id] * 100)}%`}
                    />
                  </div>
                </div>

                {/* Fader & VU Meter Section */}
                <div className="flex items-center gap-3 h-40 py-2 w-full justify-center">
                  {/* Vertical VU Meter */}
                  <div className="w-2.5 h-full bg-slate-900 rounded-full border border-slate-800 overflow-hidden flex flex-col justify-end p-0.5">
                    <div
                      style={{ height: `${Math.min(100, Math.max(4, vu * 100))}%` }}
                      className={`w-full rounded-full transition-all duration-75 ${
                        vu > 0.85
                          ? "bg-rose-500"
                          : vu > 0.65
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                    />
                  </div>

                  {/* Vertical Long Throw Fader */}
                  <div className="flex flex-col items-center h-full justify-center">
                    <input
                      type="range"
                      min="0"
                      max="1.2"
                      step="0.01"
                      value={volume}
                      onChange={(e) => onVolumeChange(ch.id, parseFloat(e.target.value))}
                      className="h-32 w-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400 [writing-mode:vertical-lr] [direction:rtl]"
                      title={`${ch.name} Volume: ${Math.round(volume * 100)}%`}
                    />
                  </div>
                </div>

                {/* Solo & Mute Buttons */}
                <div className="grid grid-cols-2 gap-1.5 w-full">
                  <button
                    id={`mixer_btn_solo_${ch.id}`}
                    onClick={() => onToggleSolo(ch.id)}
                    className={`py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isSolo
                        ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20"
                        : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                    }`}
                  >
                    SOLO
                  </button>
                  <button
                    id={`mixer_btn_mute_${ch.id}`}
                    onClick={() => onToggleMute(ch.id)}
                    className={`py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isMuted
                        ? "bg-rose-500 text-white shadow-md shadow-rose-500/20"
                        : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                    }`}
                  >
                    MUTE
                  </button>
                </div>
              </div>
            );
          })}

          {/* 7th Channel Strip: MASTER BUS */}
          <div
            id="channel_strip_master"
            className="bg-gradient-to-b from-slate-950 via-indigo-950/40 to-slate-950 rounded-2xl border border-indigo-500/50 p-3 flex flex-col items-center gap-3 shadow-xl"
          >
            <div className="flex items-center gap-1.5 w-full justify-between border-b border-indigo-500/20 pb-2">
              <div className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-xs font-bold text-indigo-300">MASTER</span>
              </div>
              <span className="text-[10px] font-mono text-indigo-300">
                -0.1 dBTP
              </span>
            </div>

            {/* Master Limiter & LUFS Indicator */}
            <div className="w-full bg-slate-900/90 p-2 rounded-xl border border-indigo-500/30 text-[10px] text-center flex flex-col gap-1">
              <span className="text-slate-400 uppercase font-semibold">Limiter & LUFS</span>
              <span className="text-sky-300 font-mono font-bold">
                {masterPreset === "club_9" ? "-9.0 LUFS" : "-14.0 LUFS"}
              </span>
              <span className="text-[9px] text-slate-500">True Peak Guard</span>
            </div>

            {/* Master Stereo Width */}
            <div className="w-full bg-slate-900/60 p-1.5 rounded-xl border border-slate-800/60 text-[9px] text-center">
              <span className="text-slate-400 block mb-0.5 font-semibold">STEREO SPREAD</span>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.1"
                defaultValue="1.0"
                className="w-full h-1 bg-slate-800 rounded accent-indigo-400 cursor-pointer"
              />
            </div>

            {/* Master Fader & Dual Stereo Meters */}
            <div className="flex items-center gap-2 h-40 py-2 w-full justify-center">
              {/* Left meter */}
              <div className="w-2 h-full bg-slate-900 rounded-full border border-slate-800 overflow-hidden flex flex-col justify-end p-0.5">
                <div
                  style={{ height: `${Math.min(100, Math.max(5, (isPlaying ? Math.random() * 0.6 + 0.35 : 0.05) * masterVolume * 100))}%` }}
                  className="w-full rounded-full bg-gradient-to-t from-emerald-400 via-amber-400 to-rose-500"
                />
              </div>

              {/* Master Fader */}
              <input
                id="master_channel_fader"
                type="range"
                min="0"
                max="1.2"
                step="0.01"
                value={masterVolume}
                onChange={(e) => onMasterVolumeChange(parseFloat(e.target.value))}
                className="h-32 w-3.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 [writing-mode:vertical-lr] [direction:rtl]"
                title={`Master Volume: ${Math.round(masterVolume * 100)}%`}
              />

              {/* Right meter */}
              <div className="w-2 h-full bg-slate-900 rounded-full border border-slate-800 overflow-hidden flex flex-col justify-end p-0.5">
                <div
                  style={{ height: `${Math.min(100, Math.max(5, (isPlaying ? Math.random() * 0.6 + 0.35 : 0.05) * masterVolume * 100))}%` }}
                  className="w-full rounded-full bg-gradient-to-t from-emerald-400 via-amber-400 to-rose-500"
                />
              </div>
            </div>

            {/* Quick Export Master */}
            <button
              onClick={onOpenExportModal}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-xs transition-all shadow-md shadow-indigo-600/30 cursor-pointer"
            >
              Exportar
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};
