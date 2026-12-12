import React, { useState, useEffect, useCallback, useRef } from "react";
import { 
  Mic2, 
  Wand2, 
  Layers, 
  SlidersHorizontal, 
  FileText, 
  Share2, 
  Radio, 
  Smartphone, 
  Download, 
  Sparkles, 
  Check, 
  ChevronRight,
  Music,
  Play,
  Pause,
  Square,
  ArrowLeft,
  Volume2,
  VolumeX,
  Keyboard,
  Disc3,
  Flame,
  Tag,
  Settings
} from "lucide-react";
import { StudioHeader } from "./components/StudioHeader";
import { PromptComposer } from "./components/PromptComposer";
import { RealAudioStudio } from "./components/RealAudioStudio";
import { CommercialPanel } from "./components/CommercialPanel";
import { DAWArrangerTimeline } from "./components/DAWArrangerTimeline";
import { DAWMixer } from "./components/DAWMixer";
import { VoiceCloningStudio } from "./components/VoiceCloningStudio";
import { LyricsChordsView } from "./components/LyricsChordsView";
import { DistributionHub } from "./components/DistributionHub";
import { ProjectVault } from "./components/ProjectVault";
import { ExportModal } from "./components/ExportModal";
import { ApkGeneratorModal } from "./components/ApkGeneratorModal";
import { SunoComparisonModal } from "./components/SunoComparisonModal";
import { ProjectSettingsModal } from "./components/ProjectSettingsModal";
import { AudioWaveformVisualizer } from "./components/AudioWaveformVisualizer";
import { SongComposition, VoiceProfile, TrackType, MasterSettings } from "./types";
import { audioEngine } from "./services/audioEngine";
import { HenizaLogo } from "./components/HenizaLogo";

const DEFAULT_VOICE: VoiceProfile = {
  id: "voice_user_main",
  name: "Minha Voz Principal (Clone HD)",
  pitchRange: "Tenor/Barítono (C3 - G4)",
  formantF1: 720,
  formantF2: 1240,
  formantF3: 2500,
  timbre: "Aveludado, presença nos médios e resposta harmônica pura",
  vibratoSpeed: 5.2,
  vibratoDepth: 0.25,
  breathiness: 0.15,
  autotuneSpeed: "Natural Pro (25ms)",
  brightness: 0.65,
  warmth: 0.85,
  isCustomUserVoice: true,
  recommendation: "Ideal para Pop, MPB, R&B e Bossa Nova.",
};

const PRESET_VOICES: VoiceProfile[] = [
  DEFAULT_VOICE,
  {
    id: "voice_pop_lyric",
    name: "Vocal Pop & R&B Melódico",
    pitchRange: "Mezzo-Soprano (A3 - C5)",
    formantF1: 850,
    formantF2: 1600,
    formantF3: 2800,
    timbre: "Brilhante, aéreo e com autotune contemporâneo",
    vibratoSpeed: 6.0,
    vibratoDepth: 0.35,
    breathiness: 0.2,
    autotuneSpeed: "Hard AutoTune (0ms)",
    brightness: 0.9,
    warmth: 0.5,
    isCustomUserVoice: false,
    recommendation: "Perfeito para Trap, Pop Funk e Eletrônico.",
  },
  {
    id: "voice_acoustic_warm",
    name: "Vocal Bossa & Acústico Intimista",
    pitchRange: "Barítono Suave (E2 - E4)",
    formantF1: 550,
    formantF2: 1050,
    formantF3: 2200,
    timbre: "Quente, intimista e com respiração natural",
    vibratoSpeed: 4.5,
    vibratoDepth: 0.15,
    breathiness: 0.3,
    autotuneSpeed: "Off (100% Orgânico)",
    brightness: 0.4,
    warmth: 0.95,
    isCustomUserVoice: false,
    recommendation: "Excelente para Bossa Nova, Folk e MPB.",
  },
];

const INITIAL_DEMO_SONG: SongComposition = {
  id: "demo_song_01",
  title: "Luz de São Paulo (Noite Acústica)",
  artist: "Meu Projeto Exclusivo",
  genre: "Bossa Nova Pop",
  subgenre: "Acústico Contemporâneo",
  mood: "Nostálgico & Envolvente",
  key: "Dm7",
  scale: "D menor natural / dórico",
  bpm: 86,
  timeSignature: "4/4",
  durationSeconds: 154,
  conceptDescription: "Bossa Nova acústica com violão sofisticado sobre noites chuvosas na cidade de São Paulo.",
  arrangementNotes: {
    drumStyle: "Vassourinha jazz com rimshots sutis",
    bassStyle: "Baixo acústico aveludado e melódico",
    harmonyStyle: "Violão de nylon com acordes com 7ª e 9ª",
    leadStyle: "Flauta e sintetizador analógico sutil",
    vocalStyle: "Intimista, aveludado e poético"
  },
  createdAt: new Date().toISOString(),
  sections: [
    {
      id: "sec_intro",
      name: "Intro Acústica",
      type: "intro",
      startBar: 1,
      barsCount: 4,
      chords: ["Dm7", "G7(13)", "Cmaj7", "A7(b13)"],
      activeTracks: ["drums", "bass", "harmony", "fx"],
      energyLevel: 0.4,
      lyrics: [
        { text: "(Violão de nylon entra dedilhado em tom nostálgico)", chord: "Dm7" },
        { text: "(Percussão suave com vassourinha e baixo aveludado)", chord: "G7(13)" },
      ],
    },
    {
      id: "sec_verse_1",
      name: "Verso 1",
      type: "verse",
      startBar: 5,
      barsCount: 8,
      chords: ["Dm7", "G7(13)", "Cmaj7", "A7(b13)", "Dm7", "G7(13)", "Em7", "A7"],
      activeTracks: ["vocals", "drums", "bass", "harmony", "fx"],
      energyLevel: 0.6,
      lyrics: [
        { text: "A garoa cai na esquina da Paulista", chord: "Dm7", notes: ["D4", "F4", "A4"] },
        { text: "O reflexo das luzes no asfalto molhado", chord: "G7(13)", notes: ["F4", "E4", "D4"] },
        { text: "Te procuro no café daquele artista", chord: "Cmaj7", notes: ["E4", "G4", "B4"] },
        { text: "Onde o tempo parece ter parado", chord: "A7(b13)", notes: ["A4", "G4", "E4"] },
      ],
    },
    {
      id: "sec_chorus_1",
      name: "Refrão",
      type: "chorus",
      startBar: 13,
      barsCount: 8,
      chords: ["Fmaj7", "G/F", "Em7", "A7(b9)", "Dm7", "G7(13)", "Cmaj7", "C7"],
      activeTracks: ["vocals", "drums", "bass", "harmony", "lead", "fx"],
      energyLevel: 0.9,
      lyrics: [
        { text: "São Paulo não dorme, mas sonha com você", chord: "Fmaj7", notes: ["A4", "C5", "E5"] },
        { text: "Entre o concreto e a canção que vai nascer", chord: "Em7", notes: ["G4", "B4", "D5"] },
        { text: "Teu sorriso é o acorde que faltava no meu peito", chord: "Dm7", notes: ["F4", "A4", "C5"] },
        { text: "Vem me encontrar, tudo faz sentido desse jeito", chord: "Cmaj7", notes: ["E4", "G4", "C5"] },
      ],
    },
    {
      id: "sec_bridge",
      name: "Ponte & Solo",
      type: "bridge",
      startBar: 21,
      barsCount: 8,
      chords: ["Bbmaj7", "Am7", "Ab7", "G7", "Gm7", "C7", "Fmaj7", "A7"],
      activeTracks: ["drums", "bass", "harmony", "lead", "fx"],
      energyLevel: 0.75,
      lyrics: [
        { text: "Deixa o vento levar toda incerteza", chord: "Bbmaj7" },
        { text: "A melodia encontra a tua beleza", chord: "Ab7" },
      ],
    },
    {
      id: "sec_final_chorus",
      name: "Refrão Final",
      type: "chorus",
      startBar: 29,
      barsCount: 8,
      chords: ["Fmaj7", "G/F", "Em7", "A7(b9)", "Dm7", "G7(13)", "Cmaj7", "A7"],
      activeTracks: ["vocals", "drums", "bass", "harmony", "lead", "fx"],
      energyLevel: 1.0,
      lyrics: [
        { text: "São Paulo não dorme, mas sonha com você", chord: "Fmaj7" },
        { text: "Entre o concreto e a canção que vai nascer", chord: "Em7" },
        { text: "Teu sorriso é o acorde que faltava no meu peito", chord: "Dm7" },
        { text: "Vem me encontrar, tudo faz sentido desse jeito", chord: "Cmaj7" },
      ],
    },
    {
      id: "sec_outro",
      name: "Outro & Fade",
      type: "outro",
      startBar: 37,
      barsCount: 4,
      chords: ["Dm7", "G7(13)", "Cmaj7(#11)"],
      activeTracks: ["drums", "bass", "harmony", "fx"],
      energyLevel: 0.3,
      lyrics: [
        { text: "(Violão finaliza com acorde Cmaj7#11 sustentado e eco natural)", chord: "Cmaj7(#11)" },
      ],
    },
  ],
  distribution: {
    isrc: "BR-HNZ-26-00412",
    upc: "789856123456",
    copyright: "© 2026 Heniza Corp. Todos os direitos reservados. Licenciado para Heniza Records.",
    coverArtPrompt: "Modern minimalist vinyl album art in dark blue and cyan neon tones.",
    coverArtColors: ["#0f172a", "#1e1b4b", "#4338ca", "#06b6d4"],
    socialCaption: "Luz de São Paulo (Noite Acústica) pela Heniza Corp já está disponível em todas as plataformas! Produzida e masterizada em 24-bit. Ouça agora! 🎧✨ #HenizaCorp #BossaNova #MusicaOriginal #NovoSingle",
    spotifyPitch: "Canção intimista unindo elementos clássicos da bossa nova com arranjo contemporâneo de 6 pistas e vocal aveludado. Catálogo oficial Heniza Records. Recomendado para as playlists 'Bossa Lounge', 'MPB Acústica' e 'Noite Suave'.",
    tiktokHookTimestamp: "0:45 - 1:00",
  },
  compliance: {
    certificateId: "",
    isrc: "",
    upc: "",
    publisher: "Heniza Corp Publishing & Music Group (Brasil / Global)",
    copyrightOwner: "Heniza Corp & Natanael Messias de Souza",
    plagiarismRisk: "",
    originalityScore: 0,
    melodicFingerprint: "",
    harmonicUniqueness: "",
    lyricOriginality: "",
    ecadStatus: "",
    contentIdStatus: "",
    verificationTimestamp: new Date().toISOString(),
    auditorNotes: "Verificação automática de originalidade ainda não disponível. Confira letra e melodia originais e declare o uso de IA antes de publicar."
  },
  voiceSync: {
    autoSyncEnabled: true,
    syllableRate: 1.0,
    formantResonanceBoost: 0.85,
    autotunePrecision: "natural",
    pitchSnap: true,
  }
};

export default function App() {
  const [song, setSong] = useState<SongComposition>(INITIAL_DEMO_SONG);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(154);
  const [activeTab, setActiveTab] = useState<"hub" | "composer" | "daw" | "mixer" | "voice" | "lyrics" | "distribute" | "vault">("hub");

  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>(PRESET_VOICES);
  const [activeVoice, setActiveVoice] = useState<VoiceProfile>(DEFAULT_VOICE);

  const [trackMutes, setTrackMutes] = useState<Record<TrackType, boolean>>({
    vocals: false, drums: false, bass: false, harmony: false, lead: false, fx: false,
  });
  const [trackSolos, setTrackSolos] = useState<Record<TrackType, boolean>>({
    vocals: false, drums: false, bass: false, harmony: false, lead: false, fx: false,
  });
  const [trackVolumes, setTrackVolumes] = useState<Record<TrackType, number>>({
    vocals: 1.0, drums: 0.85, bass: 0.9, harmony: 0.85, lead: 0.8, fx: 0.7,
  });
  const [trackPans, setTrackPans] = useState<Record<TrackType, number>>({
    vocals: 0, drums: 0, bass: 0, harmony: -0.25, lead: 0.25, fx: 0.3,
  });

  const [masterVolume, setMasterVolume] = useState(1.0);
  const [masterPreset, setMasterPreset] = useState<MasterSettings["preset"]>("streaming_14");
  const prevMasterVolumeRef = useRef<number>(1.0);
  const [shortcutToast, setShortcutToast] = useState<{ id: number; message: string; sub?: string } | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  // References to keep event handlers and listeners in sync with state
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const songRef = useRef(song);
  songRef.current = song;

  const activeVoiceRef = useRef(activeVoice);
  activeVoiceRef.current = activeVoice;

  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const masterVolumeRef = useRef(masterVolume);
  masterVolumeRef.current = masterVolume;

  const showShortcutToast = useCallback((message: string, sub?: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setShortcutToast({ id: Date.now(), message, sub });
    toastTimeoutRef.current = setTimeout(() => {
      setShortcutToast(null);
    }, 1300);
  }, []);

  const [isComposing, setIsComposing] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isApkModalOpen, setIsApkModalOpen] = useState(false);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [isProjectSettingsOpen, setIsProjectSettingsOpen] = useState(false);
  const [savedSongs, setSavedSongs] = useState<SongComposition[]>([INITIAL_DEMO_SONG]);

  // Update current song and sync with persistent list
  const handleUpdateSong = useCallback((updatedSong: SongComposition) => {
    setSong(updatedSong);
    setSavedSongs((prev) => {
      const exists = prev.some((s) => s.id === updatedSong.id);
      const next = exists ? prev.map((s) => (s.id === updatedSong.id ? updatedSong : s)) : [updatedSong, ...prev];
      try {
        localStorage.setItem("sonora_saved_songs", JSON.stringify(next));
      } catch (e) {
        console.error("Failed to save updated song to localStorage:", e);
      }
      return next;
    });
  }, []);

  // Load persistence
  useEffect(() => {
    try {
      const storedSongs = localStorage.getItem("sonora_saved_songs");
      if (storedSongs) {
        const parsed = JSON.parse(storedSongs);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedSongs(parsed);
        }
      }

      const storedVoices = localStorage.getItem("sonora_custom_voices");
      if (storedVoices) {
        const parsedV = JSON.parse(storedVoices);
        if (Array.isArray(parsedV) && parsedV.length > 0) {
          setVoiceProfiles([...PRESET_VOICES, ...parsedV]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Time update sync with AudioEngine
  useEffect(() => {
    audioEngine.setOnTimeUpdate((time) => {
      setCurrentTime(time);
    });
  }, []);

  // Transport Controls
  const handlePlayToggle = useCallback(async (isShortcut = false) => {
    if (isPlayingRef.current) {
      audioEngine.pause();
      setIsPlaying(false);
      showShortcutToast("Pausado", isShortcut ? "Atalho: [Espaço]" : undefined);
    } else {
      setIsPlaying(true);
      showShortcutToast("Reproduzindo", isShortcut ? "Atalho: [Espaço]" : undefined);
      await audioEngine.playSong(songRef.current, activeVoiceRef.current, currentTimeRef.current);
    }
  }, [showShortcutToast]);

  const handleStop = useCallback((isShortcut = false) => {
    audioEngine.stop();
    setIsPlaying(false);
    setCurrentTime(0);
    showShortcutToast("Parado no Início", isShortcut ? "Atalho: [S]" : undefined);
  }, [showShortcutToast]);

  const handleToggleMasterMute = useCallback((isShortcut = false) => {
    setMasterVolume((curr) => {
      if (curr > 0) {
        prevMasterVolumeRef.current = curr;
        audioEngine.setMasterVolume(0);
        showShortcutToast("Mudo Geral Ativado", isShortcut ? "Atalho: [M]" : undefined);
        return 0;
      } else {
        const restored = prevMasterVolumeRef.current > 0 ? prevMasterVolumeRef.current : 1.0;
        audioEngine.setMasterVolume(restored);
        showShortcutToast(`Volume Restaurado (${Math.round(restored * 100)}%)`, isShortcut ? "Atalho: [M]" : undefined);
        return restored;
      }
    });
  }, [showShortcutToast]);

  // Global Keyboard Shortcuts (Space = Play/Pause, S = Stop, M = Mute Geral)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting when user is typing in form fields, textareas, contentEditable, or selects
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toUpperCase();
      if (
        target?.isContentEditable ||
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT"
      ) {
        return;
      }

      // 1. Space: Play / Pause toggle
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        handlePlayToggle(true);
        return;
      }

      // 2. S / s key: Stop playback and rewind to start
      if (e.code === "KeyS" || e.key === "s" || e.key === "S") {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleStop(true);
          return;
        }
      }

      // 3. M / m key: Toggle Master Mute
      if (e.code === "KeyM" || e.key === "m" || e.key === "M") {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          handleToggleMasterMute(true);
          return;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handlePlayToggle, handleStop, handleToggleMasterMute]);

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    audioEngine.seek(time);
  };

  // Track Mixer adjustments
  const handleToggleMute = (track: TrackType) => {
    setTrackMutes((prev) => {
      const next = { ...prev, [track]: !prev[track] };
      audioEngine.setTrackMute(track, next[track]);
      return next;
    });
  };

  const handleToggleSolo = (track: TrackType) => {
    setTrackSolos((prev) => {
      const next = { ...prev, [track]: !prev[track] };
      audioEngine.setTrackSolo(track, next[track]);
      return next;
    });
  };

  const handleVolumeChange = (track: TrackType, val: number) => {
    setTrackVolumes((prev) => ({ ...prev, [track]: val }));
    audioEngine.setTrackVolume(track, val);
  };

  const handlePanChange = (track: TrackType, val: number) => {
    setTrackPans((prev) => ({ ...prev, [track]: val }));
    audioEngine.setTrackPan(track, val);
  };

  const handleMasterVolumeChange = (val: number) => {
    setMasterVolume(val);
    audioEngine.setMasterVolume(val);
  };

  const handleMasterPresetChange = (preset: MasterSettings["preset"]) => {
    setMasterPreset(preset);
  };

  // Save new voice profile
  const handleSaveNewVoiceProfile = (newVoice: VoiceProfile) => {
    const updated = [newVoice, ...voiceProfiles.filter((v) => v.id !== newVoice.id)];
    setVoiceProfiles(updated);
    setActiveVoice(newVoice);
    try {
      const customOnly = updated.filter((v) => v.isCustomUserVoice);
      localStorage.setItem("sonora_custom_voices", JSON.stringify(customOnly));
    } catch (e) {}
  };

  // Compose via AI Backend
  const handleCompose = async (params: {
    prompt: string;
    voiceProfile: VoiceProfile;
    genreHint?: string;
    tempoHint?: number;
    keyHint?: string;
    moodHint?: string;
  }) => {
    setIsComposing(true);
    try {
      const response = await fetch("/api/music/compose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error("Erro na composição com IA.");
      }

      const data = await response.json();
      if (data.composition) {
        const newSong: SongComposition = data.composition;
        setSong(newSong);
        setDuration(newSong.durationSeconds || 154);
        setCurrentTime(0);
        if (isPlaying) {
          audioEngine.stop();
          setIsPlaying(false);
        }

        // Save to Vault
        const updatedVault = [newSong, ...savedSongs.filter((s) => s.id !== newSong.id)];
        setSavedSongs(updatedVault);
        try {
          localStorage.setItem("sonora_saved_songs", JSON.stringify(updatedVault));
        } catch (e) {}

        setActiveTab("daw");

        // Automatically start audible playback of the newly generated song
        try {
          setIsPlaying(true);
          await audioEngine.playSong(newSong, activeVoice, 0);
        } catch (playErr) {
          console.error("Autoplay trigger error:", playErr);
        }
      }
    } catch (err) {
      console.error(err);
      alert("Houve uma falha ao compor a canção. Verifique a conexão com o servidor.");
    } finally {
      setIsComposing(false);
    }
  };

  // Load song from Vault
  const handleLoadSong = (loaded: SongComposition) => {
    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
    }
    setSong(loaded);
    setDuration(loaded.durationSeconds || 154);
    setCurrentTime(0);
    setActiveTab("daw");
  };

  // Re-Arrange via Gemini Maestro
  const [isReArranging, setIsReArranging] = useState(false);

  const handleReArrange = async (instructions: string, targetGenre?: string, targetBpm?: number, targetKey?: string) => {
    setIsReArranging(true);
    try {
      const response = await fetch("/api/music/re-arrange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentSong: song,
          instructions,
          targetGenre: targetGenre || song.genre,
          targetBpm: targetBpm || song.bpm,
          targetKey: targetKey || song.key,
        }),
      });

      if (!response.ok) {
        throw new Error("Erro ao re-arranjar com Gemini.");
      }

      const data = await response.json();
      if (data.composition) {
        const reArranged: SongComposition = data.composition;
        setSong(reArranged);
        setDuration(reArranged.durationSeconds || song.durationSeconds);
        setCurrentTime(0);
        
        // Save to Vault
        const updatedVault = [reArranged, ...savedSongs.filter((s) => s.id !== reArranged.id)];
        setSavedSongs(updatedVault);
        try {
          localStorage.setItem("sonora_saved_songs", JSON.stringify(updatedVault));
        } catch (e) {}

        // Start playback with new arrangement
        try {
          setIsPlaying(true);
          await audioEngine.playSong(reArranged, activeVoice, 0);
        } catch (playErr) {
          console.error("Autoplay trigger error:", playErr);
        }
      }
    } catch (err) {
      console.error(err);
      alert("Houve uma falha ao re-arranjar. Tente novamente.");
    } finally {
      setIsReArranging(false);
    }
  };

  const handleDeleteSong = (id: string) => {
    const updated = savedSongs.filter((s) => s.id !== id);
    setSavedSongs(updated);
    try {
      localStorage.setItem("sonora_saved_songs", JSON.stringify(updated));
    } catch (e) {}
  };

  const handleNewProject = () => {
    setActiveTab("daw");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen heniza-circuit-bg text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Studio Master Header */}
      <StudioHeader
        song={song}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        activeTab={activeTab}
        activeVoice={activeVoice}
        masterVolume={masterVolume}
        masterPreset={masterPreset}
        onPlayToggle={() => handlePlayToggle(false)}
        onStop={() => handleStop(false)}
        onSeek={handleSeek}
        onTabChange={setActiveTab}
        onToggleMasterMute={() => handleToggleMasterMute(false)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenApkModal={() => setIsApkModalOpen(true)}
        onOpenProjectSettings={() => setIsProjectSettingsOpen(true)}
        onOpenComparisonModal={() => setIsComparisonModalOpen(true)}
        onMasterVolumeChange={handleMasterVolumeChange}
        onMasterPresetChange={handleMasterPresetChange}
      />

      {/* Main Workspace Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8 flex flex-col gap-6 justify-center">
        
        {/* ======================================================== */}
        {/* ÁREA DE TRABALHO LIMPA: SOMENTE BOTÕES DE CLONAR VOZ, CRIAR MÚSICA E PLAY */}
        {/* ======================================================== */}
        {activeTab === "hub" && (
          <div className="flex flex-col gap-6 my-auto animate-fadeIn">
            
            {/* Boas-vindas / Identificação Limpa */}
            <div className="text-center space-y-1.5 pb-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#22c55e]" />
                ESTÚDIO HENIZA CORP • INTERFACE MINIMALISTA
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Produção Musical Descomplicada
              </h1>
              <p className="text-sm text-slate-400 max-w-lg mx-auto">
                Selecione uma das 3 ações abaixo para compor, clonar sua voz ou ouvir sua criação em 24-bit.
              </p>
            </div>

            {/* Os 2 Grandes Botões de Ação: CLONAR VOZ e CRIAR MÚSICA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              
              {/* 1. BOTÃO PRINCIPAL: CLONAR VOZ */}
              <button
                id="main_btn_clonar_voz"
                type="button"
                onClick={() => {
                  setActiveTab("voice");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group relative flex flex-col justify-between p-6 rounded-3xl bg-gradient-to-br from-[#061811] via-[#040e0b] to-[#0a2318] border-2 border-emerald-500/40 hover:border-emerald-400 text-left transition-all duration-300 hover:scale-[1.02] shadow-[0_10px_30px_rgba(16,185,129,0.15)] hover:shadow-[0_15px_40px_rgba(16,185,129,0.3)] cursor-pointer overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
                
                <div className="flex items-center justify-between w-full mb-6">
                  <div className="p-4 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 group-hover:scale-110 group-hover:bg-emerald-500/30 transition-all shadow-inner">
                    <Mic2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600/50 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {activeVoice.isCustomUserVoice ? "VOZ ATIVA" : "CLONE IA"}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-2">
                    <span>Clonar Voz</span>
                    <ChevronRight className="w-5 h-5 text-emerald-400 group-hover:translate-x-1 transition-transform" />
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Grave pelo microfone ou personalize os formantes vocais (F1, F2, F3) para cantar suas músicas.
                  </p>
                  <div className="pt-2 text-xs font-mono text-emerald-400/90 truncate">
                    Voz atual: <strong className="text-white">{activeVoice.name}</strong>
                  </div>
                </div>
              </button>

              {/* 2. BOTÃO PRINCIPAL: CRIAR MÚSICA */}
              <button
                id="main_btn_criar_musica"
                type="button"
                onClick={() => {
                  setActiveTab("composer");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group relative flex flex-col justify-between p-6 rounded-3xl bg-gradient-to-br from-[#0c0d24] via-[#060814] to-[#141238] border-2 border-indigo-500/40 hover:border-indigo-400 text-left transition-all duration-300 hover:scale-[1.02] shadow-[0_10px_30px_rgba(99,102,241,0.15)] hover:shadow-[0_15px_40px_rgba(99,102,241,0.3)] cursor-pointer overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all pointer-events-none" />
                
                <div className="flex items-center justify-between w-full mb-6">
                  <div className="p-4 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 group-hover:scale-110 group-hover:bg-indigo-500/30 transition-all shadow-inner">
                    <Sparkles className="w-8 h-8 text-indigo-400" />
                  </div>
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-600/50">
                    18 RITMOS BRASIL
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-white group-hover:text-indigo-300 transition-colors flex items-center gap-2">
                    <span>Criar Música</span>
                    <ChevronRight className="w-5 h-5 text-indigo-400 group-hover:translate-x-1 transition-transform" />
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Escreva o tema ou deixe a IA gerar letra autoral, harmonia com acordes reais e arranjo de 6 pistas.
                  </p>
                  <div className="pt-2 text-xs font-mono text-indigo-400/90">
                    Sertanejo, Bossa, Trap, Funk, Forró, Samba & MPB
                  </div>
                </div>
              </button>

            </div>

            {/* 3. BOTÃO PRINCIPAL & PLAYER: PLAY / PAUSAR */}
            <div className="p-6 rounded-3xl bg-[#040f0b]/95 border-2 border-emerald-600/50 shadow-[0_10px_35px_rgba(16,185,129,0.18)] flex flex-col gap-4">
              
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                
                {/* Informações da Faixa Atual */}
                <div className="flex items-center gap-4 text-center sm:text-left">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border overflow-hidden transition-all shrink-0 ${
                    isPlaying 
                      ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_20px_rgba(34,197,94,0.4)]" 
                      : "bg-[#091812] border-emerald-900 text-slate-400"
                  }`}>
                    {song.id3Metadata?.coverArtUrl || song.coverArtUrl ? (
                      <img
                        src={song.id3Metadata?.coverArtUrl || song.coverArtUrl}
                        alt="Capa"
                        className={`w-full h-full object-cover ${isPlaying ? "scale-105" : ""} transition-transform`}
                      />
                    ) : (
                      <Disc3 className={`w-7 h-7 ${isPlaying ? "animate-spin text-emerald-400" : ""}`} />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                        MÚSICA ATUAL NO PLAYER
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsProjectSettingsOpen(true)}
                        className="px-2 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/40 text-[10px] font-bold text-indigo-300 flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                        title="Personalizar Artista, Álbum, Ano e Capa da Faixa (Metadados ID3)"
                      >
                        <Tag className="w-3 h-3 text-indigo-400" />
                        <span>Metadados ID3</span>
                      </button>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white truncate max-w-xs sm:max-w-md">
                      {song.id3Metadata?.title || song.title}
                    </h3>
                    <p className="text-xs text-slate-400 flex items-center justify-center sm:justify-start gap-2 mt-0.5">
                      <span className="text-emerald-300 font-semibold">{song.id3Metadata?.artist || song.artist}</span>
                      <span>•</span>
                      <span className="text-purple-300 font-medium">{song.id3Metadata?.album || `${song.title} - Single`}</span>
                      <span>•</span>
                      <span>{song.bpm} BPM</span>
                    </p>
                  </div>
                </div>

                {/* BOTÕES DE CONTROLE DO PLAYER: PLAY, STOP, MUTE */}
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center sm:justify-end">
                  
                  {/* BOTÃO GRANDE DE PLAY / PAUSE COM ATALHO ESPAÇO */}
                  <button
                    id="hub_btn_play_toggle"
                    type="button"
                    onClick={() => handlePlayToggle(false)}
                    className={`flex items-center gap-2.5 px-5 sm:px-6 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base transition-all duration-200 active:scale-95 shadow-xl cursor-pointer ${
                      isPlaying
                        ? "bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_25px_rgba(251,191,36,0.6)] ring-4 ring-amber-400/30"
                        : "bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-400 hover:from-emerald-400 hover:to-green-300 text-slate-950 shadow-[0_0_30px_rgba(34,197,94,0.6)] ring-4 ring-emerald-400/30"
                    }`}
                    title={isPlaying ? "Pausar Música [Espaço]" : "Dar Play [Espaço]"}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950 ml-0.5" />
                        <span>Dar Play</span>
                      </>
                    )}
                    <span className="hidden sm:inline text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-950/20 text-slate-900 font-bold border border-slate-950/20">
                      Espaço
                    </span>
                  </button>

                  {/* BOTÃO STOP COM ATALHO S */}
                  <button
                    id="hub_btn_stop"
                    type="button"
                    onClick={() => handleStop(false)}
                    className="flex items-center gap-1.5 px-3.5 py-3.5 rounded-2xl bg-[#081b13] hover:bg-emerald-950 border border-emerald-900/80 text-slate-400 hover:text-emerald-400 transition-all active:scale-95 cursor-pointer shadow-md"
                    title="Parar e voltar ao início [S]"
                  >
                    <Square className="w-5 h-5 fill-current" />
                    <span className="hidden md:inline text-[10px] font-mono px-1 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold border border-emerald-800/40">
                      S
                    </span>
                  </button>

                  {/* BOTÃO MUTE GERAL COM ATALHO M */}
                  <button
                    id="hub_btn_mute"
                    type="button"
                    onClick={() => handleToggleMasterMute(false)}
                    className={`flex items-center gap-1.5 px-3.5 py-3.5 rounded-2xl border transition-all active:scale-95 cursor-pointer shadow-md ${
                      masterVolume === 0
                        ? "bg-rose-950/80 border-rose-500/80 text-rose-300 hover:bg-rose-900 shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                        : "bg-[#081b13] hover:bg-emerald-950 border-emerald-900/80 text-slate-400 hover:text-emerald-300"
                    }`}
                    title={masterVolume === 0 ? "Desmutar Áudio [M]" : "Mudo Geral [M]"}
                  >
                    {masterVolume === 0 ? (
                      <VolumeX className="w-5 h-5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                    <span className={`hidden md:inline text-[10px] font-mono px-1 py-0.5 rounded font-bold border ${
                      masterVolume === 0
                        ? "bg-rose-900/80 text-rose-200 border-rose-500/40"
                        : "bg-emerald-950 text-emerald-400 border-emerald-800/40"
                    }`}>
                      M
                    </span>
                  </button>

                </div>

              </div>

              {/* Visualizador de Áudio em Tempo Real (Waveform / Espectro Web Audio API) */}
              <AudioWaveformVisualizer
                isPlaying={isPlaying}
                isMuted={masterVolume === 0}
                songGenre={song.genre}
                songKey={song.key}
                songBpm={song.bpm}
              />

              {/* Barra de Progresso & Scrubber da Música */}
              <div className="space-y-2 pt-2 border-t border-emerald-950/80">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-400 font-bold">
                    {Math.floor(currentTime / 60)}:{String(Math.floor(currentTime % 60)).padStart(2, "0")}
                  </span>
                  {/* Barras de frequência animadas quando tocando */}
                  {isPlaying && (
                    <div className="flex items-center gap-1">
                      <span className="w-1 h-3 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1 h-5 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1 h-4 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.4s]" />
                      <span className="w-1 h-6 bg-emerald-400 rounded-full animate-bounce" />
                      <span className="w-1 h-3 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.2s]" />
                      <span className="text-[10px] text-emerald-400 font-bold ml-1">
                        {masterVolume === 0 ? "ÁUDIO MUTADO [M]" : "TOCANDO EM 24-BIT"}
                      </span>
                    </div>
                  )}
                  <span className="text-slate-500">
                    {Math.floor((duration || 154) / 60)}:{String(Math.floor((duration || 154) % 60)).padStart(2, "0")}
                  </span>
                </div>

                <input
                  id="hub_audio_scrubber"
                  type="range"
                  min="0"
                  max={duration || 154}
                  step="0.1"
                  value={currentTime}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />

                {/* Barra Explicativa de Atalhos de Teclado */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-1 text-[11px] text-slate-400 font-mono">
                  <div className="flex items-center gap-1.5 text-emerald-400/90 font-medium">
                    <Keyboard className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Atalhos rápidos de estúdio:</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <span className="inline-flex items-center gap-1 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded text-emerald-300">
                      <kbd className="bg-slate-950 px-1 py-0.2 rounded text-[10px] font-bold text-white border border-emerald-600/40">Espaço</kbd> Play / Pause
                    </span>
                    <span className="inline-flex items-center gap-1 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded text-emerald-300">
                      <kbd className="bg-slate-950 px-1 py-0.2 rounded text-[10px] font-bold text-white border border-emerald-600/40">S</kbd> Parar
                    </span>
                    <span className="inline-flex items-center gap-1 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded text-amber-300">
                      <kbd className="bg-slate-950 px-1 py-0.2 rounded text-[10px] font-bold text-amber-300 border border-amber-500/40">M</kbd> Mudo Geral
                    </span>
                  </div>
                </div>
              </div>

              <CommercialPanel />
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TELAS ESPECÍFICAS QUANDO O USUÁRIO CLICA EM UMA DAS AÇÕES */}
        {/* ======================================================== */}
        {activeTab !== "hub" && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            
            {/* Barra de Retorno Limpo ao Hub Principal */}
            <div className="flex items-center justify-between bg-[#040f0a] border border-emerald-900/80 rounded-2xl px-4 py-2.5 shadow-md">
              <button
                id="btn_back_to_clean_hub"
                type="button"
                onClick={() => setActiveTab("hub")}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-400 hover:text-slate-950 bg-emerald-950/80 hover:bg-emerald-400 px-3.5 py-1.5 rounded-xl border border-emerald-500/50 transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>← Voltar à Tela Limpa (3 Botões)</span>
              </button>

              <span className="text-xs font-mono font-semibold text-slate-300">
                {activeTab === "composer" && "Criador de Música com IA"}
                {activeTab === "voice" && "Estúdio de Clonagem Vocal"}
                {activeTab === "daw" && "Arranjo DAW & Pistas"}
                {activeTab === "mixer" && "Mesa de Mixagem"}
                {activeTab === "lyrics" && "Letra & Cifras"}
                {activeTab === "distribute" && "Distribuição & Direitos"}
                {activeTab === "vault" && "Cofre de Projetos"}
              </span>
            </div>

            {/* 1. MÓDULO DE COMPOSIÇÃO INTELIGENTE POR IA */}
            {activeTab === "composer" && (
              <div className="space-y-6">
              <RealAudioStudio />
              <details className="rounded-3xl border border-slate-700/60 bg-slate-950/60 p-4">
                <summary className="cursor-pointer font-bold text-slate-200">Prévia de arranjo (sintetizada, sem canto) — opcional</summary>
                <p className="mt-2 text-sm text-slate-400">Isto não é a música final: é uma prévia instrumental sintetizada no navegador para testar estrutura, estilo e andamento. Para gerar a música cantada de verdade, use o motor de áudio real acima.</p>
                <div className="mt-4">
              <PromptComposer
                onCompose={handleCompose}
                voiceProfiles={voiceProfiles}
                activeVoice={activeVoice}
                onSelectVoice={(v) => {
                  setActiveVoice(v);
                  audioEngine.setVoiceProfile(v);
                }}
                isComposing={isComposing}
                onInstrumentsChange={(inst) => {
                  audioEngine.setSongInstruments(inst);
                }}
              />
                </div>
              </details>
              </div>
            )}

            {/* 2. MÓDULO DE CLONAGEM VOCAL */}
            {activeTab === "voice" && (
              <VoiceCloningStudio
                voiceProfiles={voiceProfiles}
                activeVoice={activeVoice}
                onSelectVoice={(v) => {
                  setActiveVoice(v);
                  audioEngine.setVoiceProfile(v);
                }}
                onSaveNewVoiceProfile={handleSaveNewVoiceProfile}
              />
            )}

            {/* 3. MÓDULO DE ARRANJO MULTI-PISTAS DAW */}
            {activeTab === "daw" && (
              <DAWArrangerTimeline
                song={song}
                currentTime={currentTime}
                duration={duration}
                isPlaying={isPlaying}
                onSeek={handleSeek}
                onTogglePlay={handlePlayToggle}
                trackMutes={trackMutes}
                trackSolos={trackSolos}
                trackVolumes={trackVolumes}
                onToggleMute={handleToggleMute}
                onToggleSolo={handleToggleSolo}
                onVolumeChange={handleVolumeChange}
                onReArrange={handleReArrange}
                isReArranging={isReArranging}
              />
            )}

            {/* 4. MÓDULO DE MIXAGEM */}
            {activeTab === "mixer" && (
              <DAWMixer
                trackMutes={trackMutes}
                trackSolos={trackSolos}
                trackVolumes={trackVolumes}
                trackPans={trackPans}
                masterVolume={masterVolume}
                masterPreset={masterPreset}
                isPlaying={isPlaying}
                onToggleMute={handleToggleMute}
                onToggleSolo={handleToggleSolo}
                onVolumeChange={handleVolumeChange}
                onPanChange={handlePanChange}
                onMasterVolumeChange={handleMasterVolumeChange}
                onMasterPresetChange={handleMasterPresetChange}
                onOpenExportModal={() => setIsExportModalOpen(true)}
              />
            )}

            {/* 5. MÓDULO DE LETRA E CIFRAS */}
            {activeTab === "lyrics" && (
              <LyricsChordsView
                song={song}
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
              />
            )}

            {/* 6. MÓDULO DE DISTRIBUIÇÃO */}
            {activeTab === "distribute" && (
              <DistributionHub
                song={song}
                currentTime={currentTime}
                onOpenProjectSettings={() => setIsProjectSettingsOpen(true)}
              />
            )}

            {/* 7. MÓDULO DO COFRE DE PROJETOS */}
            {activeTab === "vault" && (
              <ProjectVault
                savedSongs={savedSongs}
                currentSongId={song.id}
                onLoadSong={handleLoadSong}
                onDeleteSong={handleDeleteSong}
                onNewProject={handleNewProject}
              />
            )}

          </div>
        )}

      </main>

      {/* Floating Keyboard Shortcut Notification HUD */}
      {shortcutToast && (
        <div 
          key={shortcutToast.id}
          className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-[#06140e]/95 backdrop-blur-md border-2 border-emerald-400 text-white font-bold text-sm shadow-[0_0_30px_rgba(16,185,129,0.4)] flex items-center gap-3 animate-fade-in pointer-events-none transition-all"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <div className="flex flex-col">
            <span className="text-white text-xs sm:text-sm font-semibold flex items-center gap-2">
              {shortcutToast.message}
            </span>
            {shortcutToast.sub && (
              <span className="text-[10px] text-emerald-400 font-mono font-normal">
                {shortcutToast.sub}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ID3 Metadata & Project Settings Modal */}
      {isProjectSettingsOpen && (
        <ProjectSettingsModal
          isOpen={isProjectSettingsOpen}
          onClose={() => setIsProjectSettingsOpen(false)}
          song={song}
          onUpdateSong={handleUpdateSong}
          onOpenExportModal={() => {
            setIsProjectSettingsOpen(false);
            setIsExportModalOpen(true);
          }}
        />
      )}

      {/* 24-Bit Audio & Stems Export Modal */}
      {isExportModalOpen && (
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          song={song}
          voiceProfile={activeVoice}
          onOpenProjectSettings={() => {
            setIsExportModalOpen(false);
            setIsProjectSettingsOpen(true);
          }}
        />
      )}

      {/* Android APK & PWA Generator Modal */}
      {isApkModalOpen && (
        <ApkGeneratorModal
          isOpen={isApkModalOpen}
          onClose={() => setIsApkModalOpen(false)}
          songTitle={song?.title}
        />
      )}

      {/* Suno Comparison Modal */}
      {isComparisonModalOpen && (
        <SunoComparisonModal
          isOpen={isComparisonModalOpen}
          onClose={() => setIsComparisonModalOpen(false)}
        />
      )}

      {/* Studio Status Footer with Heniza Corp Branding */}
      <footer className="border-t border-emerald-950/80 bg-[#030706] py-4 px-4 text-xs text-slate-400 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <HenizaLogo size="sm" showSlogan={true} showWordmark={true} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#22c55e]" />
              <span className="font-bold">MOTOR GEMINI 3.7 FLASH</span>
            </div>
            <span className="text-emerald-900">•</span>
            <span className="text-slate-300">48.000 Hz / 24-BIT PCM</span>
            <span className="text-emerald-900">•</span>
            <span className="text-emerald-400/90 font-semibold">HENIZA RECORDS & PUBLISHING</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
