import React, { useState, useRef, useEffect } from "react";
import { 
  Mic, 
  MicOff, 
  Upload, 
  Sparkles, 
  Play, 
  Pause, 
  Check, 
  Volume2, 
  RefreshCw, 
  Wand2, 
  Activity, 
  Sliders, 
  ShieldCheck,
  UserCheck
} from "lucide-react";
import { VoiceProfile } from "../types";
import { audioEngine } from "../services/audioEngine";

interface VoiceCloningStudioProps {
  voiceProfiles: VoiceProfile[];
  activeVoice: VoiceProfile;
  onSelectVoice: (voice: VoiceProfile) => void;
  onSaveNewVoiceProfile: (voice: VoiceProfile) => void;
}

export const VoiceCloningStudio: React.FC<VoiceCloningStudioProps> = ({
  voiceProfiles,
  activeVoice,
  onSelectVoice,
  onSaveNewVoiceProfile,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [customVoiceName, setCustomVoiceName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [autotuneSetting, setAutotuneSetting] = useState("Natural Pro (25ms)");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);

  // Clean up timer and media recorder
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Live microphone recording & visualizer
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      micAnalyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(audioBlob);
        setRecordedAudioUrl(audioUrl);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);

      // Start canvas drawing
      drawMicWaveform();
    } catch (err) {
      console.error("Microphone access error:", err);
      alert("Permissão de microfone necessária para clonar sua voz. Você também pode enviar um arquivo de áudio.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const drawMicWaveform = () => {
    if (!canvasRef.current || !micAnalyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = micAnalyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const render = () => {
      if (!isRecording) return;
      requestAnimationFrame(render);
      analyser.getByteTimeDomainData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ec4899";
      ctx.beginPath();

      const sliceWidth = canvas.width / dataArray.length;
      let x = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };
    render();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setRecordedAudioUrl(url);
      if (!customVoiceName) {
        setCustomVoiceName(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleProcessVoiceClone = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/music/voice-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customLabel: customVoiceName || "Minha Voz (Clone HD Exclusivo)",
          sampleDuration: `${recordSeconds || 6}s`,
          recordedTimbre: "Aveludado, presença nos médios e resposta harmônica pura",
        }),
      });

      const data = await response.json();
      if (data.voiceProfile) {
        const newProfile: VoiceProfile = {
          ...data.voiceProfile,
          name: customVoiceName || "Minha Voz Clonada (HD)",
          isCustomUserVoice: true,
          sampleAudioUrl: recordedAudioUrl || undefined,
        };
        onSaveNewVoiceProfile(newProfile);
        onSelectVoice(newProfile);
        audioEngine.setVoiceProfile(newProfile);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePlayVoicePreview = () => {
    if (recordedAudioUrl) {
      const audio = new Audio(recordedAudioUrl);
      setPreviewPlaying(true);
      audio.play();
      audio.onended = () => setPreviewPlaying(false);
    } else {
      // Synthesize test vocal melody using AudioEngine
      setPreviewPlaying(true);
      audioEngine.playVocalTestSnippet(activeVoice);
      setTimeout(() => setPreviewPlaying(false), 2800);
    }
  };

  const handleUpdateActiveVoiceParam = (param: keyof VoiceProfile, value: any) => {
    const updated: VoiceProfile = {
      ...activeVoice,
      [param]: value,
    };
    onSelectVoice(updated);
    audioEngine.setVoiceProfile(updated);
  };

  return (
    <div id="voice_cloning_studio_container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-6">
      <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
        <strong>Clonagem de voz: em breve.</strong> Esta tela ainda não clona voz de verdade — gravar aqui não gera uma voz utilizável nas músicas. O canto atual vem do motor de áudio real, na aba Criador.
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Mic className="w-5 h-5 text-indigo-400" />
            Laboratório de Clonagem Vocal & Calibração de Timbre
          </h2>
          <p className="text-xs text-slate-400">
            Área em preparação: a clonagem ainda não está ativa. As amostras ficam só neste navegador.
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-indigo-400" />
          <span>Em breve · ainda não ativo</span>
        </div>
      </div>

      {/* Main Grid: Recording Station + Active Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Recording & Audio Extraction */}
        <div className="lg:col-span-7 flex flex-col gap-4 bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-inner">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" />
            1. Amostrador de Voz (Gravação ou Upload)
          </h3>

          {/* Recording Canvas / Status Bar */}
          <div className="h-28 w-full bg-slate-900/80 rounded-xl border border-slate-800 relative flex flex-col items-center justify-center p-3 overflow-hidden">
            {isRecording ? (
              <>
                <canvas ref={canvasRef} width={400} height={100} className="w-full h-full absolute inset-0 opacity-80" />
                <div className="relative z-10 flex flex-col items-center gap-1">
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-950 border border-rose-600 text-rose-300 text-xs font-mono animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    Gravando Voz: {recordSeconds}s
                  </span>
                  <p className="text-[11px] text-slate-400 text-center">
                    Cante ou fale uma frase com clareza para calibrar formantes...
                  </p>
                </div>
              </>
            ) : recordedAudioUrl ? (
              <div className="flex flex-col items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-950 border border-emerald-700 text-emerald-300 text-xs font-medium flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  Amostra de Voz Pronta para Análise
                </span>
                <button
                  type="button"
                  onClick={handlePlayVoicePreview}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white flex items-center gap-1.5 transition-all"
                >
                  {previewPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>Ouvir Amostra Gravada</span>
                </button>
              </div>
            ) : (
              <div className="text-center text-slate-500 text-xs flex flex-col items-center gap-1.5">
                <Mic className="w-6 h-6 text-slate-600" />
                <span>Nenhuma amostra capturada. Clique em gravar ou faça upload.</span>
              </div>
            )}
          </div>

          {/* Action Buttons: Record & Upload */}
          <div className="flex flex-wrap items-center gap-2">
            {!isRecording ? (
              <button
                id="btn_start_voice_recording"
                type="button"
                onClick={startRecording}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-semibold text-xs shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>Gravar com Microfone</span>
              </button>
            ) : (
              <button
                id="btn_stop_voice_recording"
                type="button"
                onClick={stopRecording}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 font-semibold text-xs border border-rose-500/50 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <MicOff className="w-4 h-4" />
                <span>Parar Gravação</span>
              </button>
            )}

            <label className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-medium text-xs border border-slate-800 flex items-center justify-center gap-2 transition-all cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload Amostra (WAV/MP3)</span>
              <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {/* Voice Clone Profiling Form */}
          <div className="border-t border-slate-900 pt-3 flex flex-col gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Nome do seu Clone Vocal:</label>
              <input
                id="input_custom_voice_name"
                type="text"
                value={customVoiceName}
                onChange={(e) => setCustomVoiceName(e.target.value)}
                placeholder="Ex: Minha Voz Principal HD (Clone 01)"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              id="btn_extract_voice_clone"
              type="button"
              disabled={isAnalyzing || (!recordedAudioUrl && !customVoiceName)}
              onClick={handleProcessVoiceClone}
              className={`w-full py-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all ${
                isAnalyzing || (!recordedAudioUrl && !customVoiceName)
                  ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-800"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/25 cursor-pointer"
              }`}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Extraindo Formantes e Treinando Perfil Vocal...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Calibrar & Salvar Clone de Voz</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Col: Active Voice Parameters & Voice Library */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Active Voice Specs Card */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-indigo-500/40 flex flex-col gap-3 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                Clone Vocal Ativo na Mix
              </span>
              <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 font-mono text-[10px] border border-indigo-700/50">
                {activeVoice.autotuneSpeed}
              </span>
            </div>

            <div>
              <h4 className="text-base font-bold text-white">{activeVoice.name}</h4>
              <p className="text-xs text-slate-400">{activeVoice.timbre}</p>
            </div>

            {/* Formant frequency technical meters */}
            <div className="grid grid-cols-3 gap-2 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800 text-center">
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">F1 (Garganta)</span>
                <span className="text-xs font-bold text-sky-400 font-mono">{activeVoice.formantF1} Hz</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">F2 (Boca/Vogal)</span>
                <span className="text-xs font-bold text-indigo-400 font-mono">{activeVoice.formantF2} Hz</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">F3 (Brilho)</span>
                <span className="text-xs font-bold text-rose-400 font-mono">{activeVoice.formantF3} Hz</span>
              </div>
            </div>

            {/* Test Vocal Timbre Live Button */}
            <button
              id="btn_test_active_vocal_timbre"
              type="button"
              onClick={handlePlayVoicePreview}
              className={`w-full py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                previewPlaying
                  ? "bg-indigo-600 border-indigo-400 text-white animate-pulse"
                  : "bg-slate-900 hover:bg-slate-800 border-slate-800 text-indigo-300 hover:text-white"
              }`}
            >
              {previewPlaying ? <Volume2 className="w-4 h-4 animate-bounce" /> : <Play className="w-4 h-4 text-indigo-400" />}
              <span>{previewPlaying ? "Sintetizando Timbre Vocal..." : "Testar Timbre Vocal (Arpeggio)"}</span>
            </button>

            {/* Auto-tune style quick selector */}
            <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-900">
              <label className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                <span>Modo de Afinação & Auto-Tune:</span>
                <span className="text-indigo-400 font-mono">{activeVoice.autotuneSpeed || "Pro Natural"}</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { label: "Natural Pro (25ms)", val: "Natural Pro (25ms)" },
                  { label: "Modern Pop (12ms)", val: "Modern Pop (12ms)" },
                  { label: "Hard Tune (0ms)", val: "Hard Robotic (0ms)" },
                  { label: "Bossa Soft (40ms)", val: "Bossa Soft (40ms)" }
                ].map(opt => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleUpdateActiveVoiceParam("autotuneSpeed", opt.val)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border text-left transition-all ${
                      activeVoice.autotuneSpeed === opt.val
                        ? "bg-indigo-950/80 border-indigo-500 text-indigo-200 font-bold"
                        : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] text-slate-400 bg-slate-900/40 p-2 rounded-lg border border-slate-800/60">
              <span className="font-semibold text-slate-300">Recomendação IA: </span>
              {activeVoice.recommendation}
            </div>
          </div>

          {/* Available Voice Models Selector */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-2">
            <span className="text-xs font-bold text-white">Biblioteca de Vozes Disponíveis:</span>
            <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
              {voiceProfiles.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => {
                    onSelectVoice(prof);
                    audioEngine.setVoiceProfile(prof);
                  }}
                  className={`p-2 rounded-xl text-left border flex items-center justify-between transition-all ${
                    activeVoice.id === prof.id
                      ? "bg-indigo-950/60 border-indigo-500 text-white"
                      : "bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300"
                  }`}
                >
                  <div className="truncate">
                    <span className="text-xs font-semibold block truncate">
                      {prof.name} {prof.isCustomUserVoice ? "⭐" : ""}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate block">
                      {prof.pitchRange}
                    </span>
                  </div>
                  {activeVoice.id === prof.id && (
                    <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
