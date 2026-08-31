import React, { useEffect, useRef, useState, useCallback } from "react";
import { 
  Activity, 
  Waves, 
  BarChart3, 
  Layers, 
  Sparkles, 
  Volume2, 
  Maximize2, 
  Minimize2, 
  Mic2, 
  Drum, 
  Music2, 
  Zap, 
  Radio, 
  Eye, 
  ShieldCheck,
  Cpu
} from "lucide-react";
import { audioEngine } from "../services/audioEngine";
import { TrackType } from "../types";

export type VisualizerMode = "waveform" | "spectrum" | "hybrid" | "multitrack";
export type VisualizerTheme = "emerald" | "cyber" | "sunset" | "aurora";

interface AudioWaveformVisualizerProps {
  isPlaying: boolean;
  isMuted?: boolean;
  className?: string;
  songGenre?: string;
  songKey?: string;
  songBpm?: number;
}

const TRACKS_METADATA: { id: TrackType; name: string; icon: any; color: string; rgb: string }[] = [
  { id: "vocals", name: "Voz", icon: Mic2, color: "text-rose-400 border-rose-500/40 bg-rose-500/10", rgb: "244, 63, 94" },
  { id: "drums", name: "Bateria", icon: Drum, color: "text-amber-400 border-amber-500/40 bg-amber-500/10", rgb: "245, 158, 11" },
  { id: "bass", name: "Baixo", icon: Activity, color: "text-emerald-400 border-emerald-500/40 bg-emerald-500/10", rgb: "16, 185, 129" },
  { id: "harmony", name: "Harmonia", icon: Music2, color: "text-sky-400 border-sky-500/40 bg-sky-500/10", rgb: "14, 165, 233" },
  { id: "lead", name: "Lead/Solo", icon: Zap, color: "text-purple-400 border-purple-500/40 bg-purple-500/10", rgb: "168, 85, 247" },
  { id: "fx", name: "FX/Amb", icon: Radio, color: "text-cyan-400 border-cyan-500/40 bg-cyan-500/10", rgb: "6, 182, 212" },
];

const FREQ_RANGES = [
  { label: "SUB", range: "20-60 Hz", minBin: 0, maxBin: 3 },
  { label: "GRAVE", range: "60-250 Hz", minBin: 3, maxBin: 14 },
  { label: "MÉDIO-GRAVE", range: "250-500 Hz", minBin: 14, maxBin: 28 },
  { label: "MÉDIO", range: "500-2 kHz", minBin: 28, maxBin: 110 },
  { label: "PRESENÇA", range: "2-6 kHz", minBin: 110, maxBin: 330 },
  { label: "AR / BRILHO", range: "6-20 kHz", minBin: 330, maxBin: 511 },
];

const THEME_CONFIGS: Record<VisualizerTheme, {
  name: string;
  primary: string;
  secondary: string;
  glow: string;
  accent: string;
  gradient: [string, string, string];
}> = {
  emerald: {
    name: "Estúdio Esmeralda",
    primary: "#10b981",
    secondary: "#06b6d4",
    glow: "rgba(16, 185, 129, 0.4)",
    accent: "#34d399",
    gradient: ["#10b981", "#34d399", "#22d3ee"]
  },
  cyber: {
    name: "Cyber Cyan",
    primary: "#06b6d4",
    secondary: "#3b82f6",
    glow: "rgba(6, 182, 212, 0.4)",
    accent: "#67e8f9",
    gradient: ["#06b6d4", "#3b82f6", "#818cf8"]
  },
  sunset: {
    name: "Sunset Gold",
    primary: "#f59e0b",
    secondary: "#f43f5e",
    glow: "rgba(245, 158, 11, 0.4)",
    accent: "#fbbf24",
    gradient: ["#f59e0b", "#f97316", "#f43f5e"]
  },
  aurora: {
    name: "Aurora Neon",
    primary: "#a855f7",
    secondary: "#ec4899",
    glow: "rgba(168, 85, 247, 0.4)",
    accent: "#c084fc",
    gradient: ["#a855f7", "#ec4899", "#06b6d4"]
  }
};

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  isPlaying,
  isMuted = false,
  className = "",
  songGenre = "Geral",
  songKey = "C",
  songBpm = 120
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Visualizer settings state
  const [mode, setMode] = useState<VisualizerMode>("waveform");
  const [theme, setTheme] = useState<VisualizerTheme>("emerald");
  const [gainBoost, setGainBoost] = useState<number>(1.2); // 1.0x to 2.0x amplitude scale
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Live Metrics state updated from real Web Audio nodes
  const [metrics, setMetrics] = useState({
    peakDb: -60,
    rmsEnergy: 0,
    activeBand: "Aguardando sinal",
    activeStemsCount: 0,
    subEnergy: 0,
    bassEnergy: 0,
    midEnergy: 0,
    highEnergy: 0,
    trackEnergies: {
      vocals: 0,
      drums: 0,
      bass: 0,
      harmony: 0,
      lead: 0,
      fx: 0
    } as Record<TrackType, number>
  });

  // Frequency Peak Hold Array for smooth falling caps
  const peakHoldRef = useRef<Float32Array>(new Float32Array(64));
  const peakDecaySpeedRef = useRef<Float32Array>(new Float32Array(64));

  // Audio Analysis and Canvas Animation Loop
  const renderVisualizer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const masterAnalyser = audioEngine.getMasterAnalyser();
    const currentTheme = THEME_CONFIGS[theme];

    // Clear canvas with subtle dark studio background
    ctx.fillStyle = "#030806";
    ctx.fillRect(0, 0, width, height);

    // Draw Studio Grid
    ctx.strokeStyle = "rgba(16, 185, 129, 0.08)";
    ctx.lineWidth = 1;

    // Horizontal grid lines (dB / Amplitude markings)
    const horizontalGridSteps = 4;
    for (let i = 1; i < horizontalGridSteps; i++) {
      const y = (height / horizontalGridSteps) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Vertical grid lines (Time / Frequency markings)
    const verticalGridSteps = 8;
    for (let i = 1; i < verticalGridSteps; i++) {
      const x = (width / verticalGridSteps) * i;
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Center baseline
    const centerY = height / 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();

    // If not playing or no analyser yet: render gentle resting wave
    if (!isPlaying || !masterAnalyser || isMuted) {
      const time = performance.now() * 0.002;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(16, 185, 129, 0.3)";
      ctx.beginPath();
      
      for (let x = 0; x < width; x += 4) {
        const progress = x / width;
        const envelope = Math.sin(progress * Math.PI); // tapering edges
        const wave = Math.sin(x * 0.03 + time) * 3 * envelope;
        const y = centerY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Reset metrics when resting
      if (Math.random() < 0.05) {
        setMetrics(prev => ({
          ...prev,
          peakDb: -60,
          rmsEnergy: 0,
          activeBand: isMuted ? "Áudio Mutado [M]" : "Aguardando Reprodução",
          activeStemsCount: 0,
          subEnergy: 0,
          bassEnergy: 0,
          midEnergy: 0,
          highEnergy: 0,
          trackEnergies: { vocals: 0, drums: 0, bass: 0, harmony: 0, lead: 0, fx: 0 }
        }));
      }

      animationFrameRef.current = requestAnimationFrame(renderVisualizer);
      return;
    }

    // --- REAL WEB AUDIO DATA EXTRACTION ---
    const bufferLength = masterAnalyser.frequencyBinCount; // 512 bins for fftSize=1024
    const timeDomainData = new Uint8Array(bufferLength);
    const frequencyData = new Uint8Array(bufferLength);

    masterAnalyser.getByteTimeDomainData(timeDomainData);
    masterAnalyser.getByteFrequencyData(frequencyData);

    // Calculate Real Peak Level and RMS Energy
    let sumSquares = 0;
    let maxSampleVal = 0;

    for (let i = 0; i < bufferLength; i++) {
      const normalizedSample = (timeDomainData[i] - 128) / 128; // -1.0 to 1.0
      sumSquares += normalizedSample * normalizedSample;
      const absSample = Math.abs(normalizedSample);
      if (absSample > maxSampleVal) {
        maxSampleVal = absSample;
      }
    }

    const rms = Math.sqrt(sumSquares / bufferLength);
    const peakDb = maxSampleVal > 0.0001 ? Math.max(-60, 20 * Math.log10(maxSampleVal)) : -60;

    // Calculate band energies
    const subSum = frequencyData.slice(0, 4).reduce((a, b) => a + b, 0) / (4 * 255);
    const bassSum = frequencyData.slice(4, 15).reduce((a, b) => a + b, 0) / (11 * 255);
    const midSum = frequencyData.slice(15, 110).reduce((a, b) => a + b, 0) / (95 * 255);
    const highSum = frequencyData.slice(110, 350).reduce((a, b) => a + b, 0) / (240 * 255);

    // Determine Dominant Active Frequency Band
    let currentActiveBand = "Balanço Geral";
    const maxBandVal = Math.max(subSum, bassSum, midSum, highSum);
    if (maxBandVal > 0.15) {
      if (maxBandVal === subSum) currentActiveBand = "Sub-Grave / Bumbo Punch";
      else if (maxBandVal === bassSum) currentActiveBand = "Grave / Contrabaixo";
      else if (maxBandVal === midSum) currentActiveBand = "Médios / Harmonia & Chords";
      else currentActiveBand = "Agudos / Voz & Pratos";
    } else {
      currentActiveBand = "Sinal Suave / Transição";
    }

    // Inspect individual track analysers to verify multi-stem activity
    const trackEnergies: Record<TrackType, number> = {
      vocals: 0,
      drums: 0,
      bass: 0,
      harmony: 0,
      lead: 0,
      fx: 0
    };

    let activeStems = 0;
    const trackKeys: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];
    trackKeys.forEach(tKey => {
      const tAnalyser = audioEngine.getTrackAnalyser(tKey);
      if (tAnalyser) {
        const tData = new Uint8Array(tAnalyser.frequencyBinCount);
        tAnalyser.getByteFrequencyData(tData);
        let tSum = 0;
        for (let i = 0; i < tData.length; i++) {
          tSum += tData[i];
        }
        const avg = tSum / (tData.length * 255);
        trackEnergies[tKey] = avg;
        if (avg > 0.04) activeStems++;
      }
    });

    // Periodically update React state metrics (throttled)
    if (Math.random() < 0.2) {
      setMetrics({
        peakDb: Math.round(peakDb * 10) / 10,
        rmsEnergy: Math.round(rms * 100),
        activeBand: currentActiveBand,
        activeStemsCount: activeStems,
        subEnergy: Math.round(subSum * 100),
        bassEnergy: Math.round(bassSum * 100),
        midEnergy: Math.round(midSum * 100),
        highEnergy: Math.round(highSum * 100),
        trackEnergies
      });
    }

    // =========================================================================
    // MODE 1: OSCILLOSCOPE REAL-TIME WAVEFORM
    // =========================================================================
    if (mode === "waveform" || mode === "hybrid") {
      if (mode === "hybrid") {
        // Render soft frequency backdrop curve first
        const numBands = 48;
        const stepWidth = width / numBands;
        ctx.beginPath();
        ctx.moveTo(0, height);

        for (let i = 0; i < numBands; i++) {
          // Non-linear frequency distribution (more bins in musical range)
          const freqIndex = Math.min(bufferLength - 1, Math.floor(Math.pow(i / numBands, 2) * (bufferLength * 0.8)));
          const rawVal = (frequencyData[freqIndex] / 255) * gainBoost;
          const barHeight = Math.min(height * 0.85, rawVal * height * 0.7);
          const x = i * stepWidth;
          const y = height - barHeight;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();

        const hybridGrad = ctx.createLinearGradient(0, 0, 0, height);
        hybridGrad.addColorStop(0, "rgba(6, 182, 212, 0.35)");
        hybridGrad.addColorStop(0.5, "rgba(16, 185, 129, 0.2)");
        hybridGrad.addColorStop(1, "rgba(3, 8, 6, 0.0)");
        ctx.fillStyle = hybridGrad;
        ctx.fill();
      }

      // Draw Oscilloscope Waveform
      const sliceWidth = width / bufferLength;
      let x = 0;

      // Outer Glow Pass
      ctx.shadowColor = currentTheme.glow;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.5;

      const waveGrad = ctx.createLinearGradient(0, 0, width, 0);
      waveGrad.addColorStop(0, currentTheme.gradient[0]);
      waveGrad.addColorStop(0.5, currentTheme.gradient[1]);
      waveGrad.addColorStop(1, currentTheme.gradient[2]);
      ctx.strokeStyle = waveGrad;

      ctx.beginPath();
      for (let i = 0; i < bufferLength; i++) {
        const v = (timeDomainData[i] / 128.0) - 1.0; // -1.0 to 1.0
        const boostedV = v * gainBoost;
        const y = centerY + (boostedV * (height * 0.44));

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }
      ctx.stroke();

      // Mirror reflection shadow under waveform for visual depth
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(16, 185, 129, 0.15)";
      ctx.beginPath();
      x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = (timeDomainData[i] / 128.0) - 1.0;
        const y = centerY - (v * gainBoost * (height * 0.22));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.stroke();
    }

    // =========================================================================
    // MODE 2: FFT FREQUENCY SPECTRUM (64 High-Precision Bands)
    // =========================================================================
    if (mode === "spectrum") {
      const numBars = 56;
      const barSpacing = 2;
      const totalSpacing = barSpacing * (numBars - 1);
      const barWidth = (width - totalSpacing) / numBars;

      for (let i = 0; i < numBars; i++) {
        // Logarithmic scale mapping to fit musical octaves across the screen
        const logIndex = Math.floor(Math.pow(i / numBars, 2.2) * (bufferLength * 0.75));
        const safeIndex = Math.min(bufferLength - 1, Math.max(0, logIndex));
        const rawMagnitude = (frequencyData[safeIndex] / 255) * gainBoost;
        const barHeight = Math.max(3, Math.min(height - 10, rawMagnitude * (height - 16)));

        const x = i * (barWidth + barSpacing);
        const y = height - barHeight;

        // Smooth Peak Hold Decay Logic
        if (barHeight > peakHoldRef.current[i]) {
          peakHoldRef.current[i] = barHeight;
          peakDecaySpeedRef.current[i] = 0;
        } else {
          peakDecaySpeedRef.current[i] += 0.35;
          peakHoldRef.current[i] = Math.max(0, peakHoldRef.current[i] - peakDecaySpeedRef.current[i]);
        }

        // Bar Color Gradient based on frequency band
        const barGrad = ctx.createLinearGradient(0, height, 0, y);
        if (i < 8) {
          // Sub / Deep Bass -> Amber/Red
          barGrad.addColorStop(0, "#059669");
          barGrad.addColorStop(0.7, "#f59e0b");
          barGrad.addColorStop(1, "#ef4444");
        } else if (i < 24) {
          // Low Mid / Chords -> Emerald/Green
          barGrad.addColorStop(0, "#047857");
          barGrad.addColorStop(0.7, "#10b981");
          barGrad.addColorStop(1, "#34d399");
        } else if (i < 40) {
          // Mid / Vocal Presence -> Cyan/Blue
          barGrad.addColorStop(0, "#0e7490");
          barGrad.addColorStop(0.7, "#06b6d4");
          barGrad.addColorStop(1, "#38bdf8");
        } else {
          // High / Air Brilliance -> Violet/Pink
          barGrad.addColorStop(0, "#7c3aed");
          barGrad.addColorStop(0.7, "#a855f7");
          barGrad.addColorStop(1, "#f43f5e");
        }

        ctx.fillStyle = barGrad;
        ctx.fillRect(x, y, barWidth, barHeight);

        // Draw Falling Peak Cap
        const peakY = height - peakHoldRef.current[i];
        if (peakY < height - 4) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x, peakY, barWidth, 2);
        }
      }
    }

    // =========================================================================
    // MODE 3: MULTI-TRACK ACTIVITY MONITORS (6 Stems Real-Time Verification)
    // =========================================================================
    if (mode === "multitrack") {
      const channelHeight = height / 6;

      TRACKS_METADATA.forEach((track, idx) => {
        const yTop = idx * channelHeight;
        const yCenter = yTop + channelHeight / 2;
        const tAnalyser = audioEngine.getTrackAnalyser(track.id);

        // Channel separator
        if (idx > 0) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
          ctx.beginPath();
          ctx.moveTo(0, yTop);
          ctx.lineTo(width, yTop);
          ctx.stroke();
        }

        if (tAnalyser) {
          const tTimeData = new Uint8Array(tAnalyser.frequencyBinCount);
          tAnalyser.getByteTimeDomainData(tTimeData);
          const tEnergy = trackEnergies[track.id] || 0;

          // Track Waveform Line
          ctx.beginPath();
          ctx.strokeStyle = tEnergy > 0.04 ? `rgb(${track.rgb})` : "rgba(100, 116, 139, 0.3)";
          ctx.lineWidth = tEnergy > 0.04 ? 2 : 1;

          const slice = width / tTimeData.length;
          let tx = 0;
          for (let i = 0; i < tTimeData.length; i++) {
            const v = (tTimeData[i] / 128.0) - 1.0;
            const ty = yCenter + (v * (channelHeight * 0.4) * gainBoost);
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
            tx += slice;
          }
          ctx.stroke();

          // Channel Name & Energy Label
          ctx.fillStyle = tEnergy > 0.04 ? `rgb(${track.rgb})` : "#64748b";
          ctx.font = "bold 10px monospace";
          ctx.fillText(`${track.name.toUpperCase()} ${Math.round(tEnergy * 100)}%`, 10, yCenter + 3);
        }
      });
    }

    animationFrameRef.current = requestAnimationFrame(renderVisualizer);
  }, [isPlaying, isMuted, mode, theme, gainBoost]);

  // Handle Canvas Resize and Retina Scaling
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const targetWidth = Math.max(300, Math.floor(rect.width));
      const targetHeight = isExpanded ? 240 : 130;

      canvas.width = targetWidth * dpr;
      canvas.height = targetHeight * dpr;
      canvas.style.width = `${targetWidth}px`;
      canvas.style.height = `${targetHeight}px`;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
    };
  }, [isExpanded]);

  // Start Animation Loop
  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(renderVisualizer);
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [renderVisualizer]);

  return (
    <div 
      id="audio_waveform_visualizer_container"
      ref={containerRef}
      className={`relative w-full rounded-2xl bg-[#030907] border-2 border-emerald-600/40 p-3 sm:p-4 shadow-[0_8px_30px_rgba(0,0,0,0.6)] flex flex-col gap-3 transition-all duration-300 ${className}`}
    >
      {/* Visualizer Header: Mode Selector & Real-Time Signal Indicators */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pb-2 border-b border-emerald-950/80">
        
        {/* Left: Signal Badge & Live Audio Status */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${
              isPlaying && !isMuted ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" : "bg-slate-600"
            }`} />
            <span className="font-bold text-white">
              {isPlaying && !isMuted ? "ANALISADOR WEB AUDIO REAL" : "DSP STANDBY"}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>48 kHz / 24-BIT</span>
          </div>

          {/* Active Band Dominance Notification */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-[11px] font-mono text-emerald-300 truncate max-w-[200px] sm:max-w-xs">
            <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">{metrics.activeBand}</span>
          </div>
        </div>

        {/* Right: Mode Switchers (Onda, FFT, Híbrido, 6 Stems) */}
        <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
          
          <div className="flex items-center bg-[#071912] p-0.5 rounded-xl border border-emerald-900/80">
            <button
              type="button"
              onClick={() => setMode("waveform")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === "waveform"
                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Forma de Onda / Osciloscópio (Tempo Real)"
            >
              <Waves className="w-3.5 h-3.5" />
              <span>Onda</span>
            </button>

            <button
              type="button"
              onClick={() => setMode("spectrum")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === "spectrum"
                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Espectro de Frequências FFT (64 Bandas)"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Espectro FFT</span>
            </button>

            <button
              type="button"
              onClick={() => setMode("hybrid")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === "hybrid"
                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Visualização Híbrida (Onda + FFT)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Híbrido</span>
            </button>

            <button
              type="button"
              onClick={() => setMode("multitrack")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mode === "multitrack"
                  ? "bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Verificar Atividade Individual das 6 Pistas / Stems"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>6 Stems</span>
            </button>
          </div>

          {/* Theme Color Selector */}
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as VisualizerTheme)}
            className="bg-[#071912] border border-emerald-900/80 text-emerald-300 text-xs rounded-xl px-2 py-1 outline-none cursor-pointer hidden sm:inline-block"
            title="Mudar Paleta de Cores do Analisador"
          >
            <option value="emerald">Esmeralda</option>
            <option value="cyber">Cyber Cyan</option>
            <option value="sunset">Sunset Gold</option>
            <option value="aurora">Aurora Neon</option>
          </select>

          {/* Expand/Collapse Height Toggle */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-xl bg-[#071912] hover:bg-emerald-950 border border-emerald-900 text-slate-400 hover:text-white transition-all cursor-pointer"
            title={isExpanded ? "Reduzir Altura" : "Expandir Visualizador"}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

        </div>
      </div>

      {/* Main Visualizer Canvas Screen */}
      <div className="relative w-full rounded-xl overflow-hidden bg-[#030806] border border-emerald-950 shadow-inner flex items-center justify-center">
        <canvas
          id="audio_live_waveform_canvas"
          ref={canvasRef}
          className="w-full block"
          style={{ height: isExpanded ? "240px" : "130px" }}
        />

        {/* Real-time Peak and RMS HUD Overlay on Top-Right of Canvas */}
        <div className="absolute top-2 right-3 pointer-events-none flex items-center gap-2 text-[10px] font-mono bg-[#030907]/80 backdrop-blur-md px-2.5 py-1 rounded-lg border border-emerald-500/30 text-slate-300">
          <span className="text-slate-400">PICO:</span>
          <span className={`font-bold ${metrics.peakDb > -3 ? "text-amber-400" : "text-emerald-400"}`}>
            {metrics.peakDb > -60 ? `${metrics.peakDb} dB` : "-∞ dB"}
          </span>
          <span className="text-emerald-900">•</span>
          <span className="text-slate-400">RMS:</span>
          <span className="font-bold text-cyan-300">{metrics.rmsEnergy}%</span>
          <span className="text-emerald-900">•</span>
          <span className="text-slate-400">STEMS:</span>
          <span className="font-bold text-emerald-400">{metrics.activeStemsCount}/6</span>
        </div>

        {/* Frequency Range Markers at bottom of Spectrum mode */}
        {mode === "spectrum" && (
          <div className="absolute bottom-1 left-0 right-0 px-2 flex justify-between text-[9px] font-mono text-slate-500 pointer-events-none">
            {FREQ_RANGES.map((f, idx) => (
              <span key={idx} className="hidden sm:inline">
                {f.label} <span className="text-slate-600 font-normal">({f.range})</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Diagnostic Bar: Multi-Stem Activity Verification Chips */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono">
        
        {/* Real-time Stems Activity Lights */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-slate-400 font-bold mr-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Sinal Real por Pista:</span>
          </span>

          {TRACKS_METADATA.map((t) => {
            const energy = metrics.trackEnergies[t.id] || 0;
            const isLive = energy > 0.04 && isPlaying && !isMuted;
            const Icon = t.icon;

            return (
              <div
                key={t.id}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-all ${
                  isLive
                    ? t.color
                    : "bg-[#06120d] border-emerald-950/60 text-slate-600"
                }`}
                title={`Pista ${t.name}: ${isLive ? `Sinal Ativo (${Math.round(energy * 100)}%)` : "Em repouso / pausa"}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? "bg-current animate-ping" : "bg-slate-700"
                }`} />
                <Icon className="w-3 h-3" />
                <span>{t.name}</span>
                {isLive && <span className="text-[9px] opacity-80">{Math.round(energy * 100)}%</span>}
              </div>
            );
          })}
        </div>

        {/* Amplitude Gain Scaling Control (Zoom) */}
        <div className="flex items-center gap-2 self-end sm:self-auto text-[11px] text-slate-400">
          <span>Ganho Visual:</span>
          <div className="flex items-center gap-1 bg-[#06120d] p-0.5 rounded-lg border border-emerald-950">
            {[1.0, 1.4, 2.0].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGainBoost(g)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                  gainBoost === g
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {g}x
              </button>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
