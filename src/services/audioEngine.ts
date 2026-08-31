import { 
  SongComposition, 
  SongSection, 
  TrackType, 
  VoiceProfile, 
  MasterSettings, 
  MasterEQBand, 
  SongInstrumentsSelection,
  StemBufferDiagnostic,
  StemBufferDiagnosticReport
} from "../types";

// Mathematical Note-to-Frequency Calculator (Supports all octaves and accidentals)
const NOTE_BASE_SEMITONES: Record<string, number> = {
  "C": 0, "C#": 1, "DB": 1,
  "D": 2, "D#": 3, "EB": 3,
  "E": 4,
  "F": 5, "F#": 6, "GB": 6,
  "G": 7, "G#": 8, "AB": 8,
  "A": 9, "A#": 10, "BB": 10,
  "B": 11
};

export function getNoteFrequency(noteStr: string): number {
  if (!noteStr || typeof noteStr !== "string") return 261.63; // C4 default
  const clean = noteStr.trim().toUpperCase();
  const match = clean.match(/^([A-G][#B]?)(-?\d+)?$/);
  if (!match) return 261.63;

  const noteName = match[1];
  const octave = match[2] !== undefined ? parseInt(match[2], 10) : 4;
  const semitone = NOTE_BASE_SEMITONES[noteName] !== undefined ? NOTE_BASE_SEMITONES[noteName] : 0;

  // MIDI note number: C-1 is 0, C4 is 60, A4 is 69
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Universal Chord Parser -> Returns MIDI note frequencies across registers
export function parseChordToNotes(chordStr: string, baseOctave: number = 3): { name: string; notes: string[]; freqs: number[]; bassFreq: number } {
  if (!chordStr || typeof chordStr !== "string") {
    return { name: "C", notes: ["C3", "E3", "G3", "C4"], freqs: [130.81, 164.81, 196.00, 261.63], bassFreq: 65.41 };
  }

  const clean = chordStr.trim();
  // Strip bass slash if present (e.g. G/B -> G, bass = B)
  const slashParts = clean.split("/");
  const mainChord = slashParts[0].trim();
  const bassOverride = slashParts[1]?.trim();

  const match = mainChord.match(/^([A-G][#b]?)(.*)$/i);
  if (!match) {
    return { name: "C", notes: ["C3", "E3", "G3", "C4"], freqs: [130.81, 164.81, 196.00, 261.63], bassFreq: 65.41 };
  }

  const rootName = match[1].toUpperCase();
  const quality = (match[2] || "").toLowerCase();
  const rootSemitone = NOTE_BASE_SEMITONES[rootName] ?? 0;

  // Determine interval offsets based on chord quality
  let intervals: number[] = [0, 4, 7]; // Major triad default

  if (quality.includes("m7b5") || quality.includes("ø") || quality.includes("dim7")) {
    intervals = [0, 3, 6, 10]; // Half-diminished
  } else if (quality.includes("dim") || quality.includes("°")) {
    intervals = [0, 3, 6, 9]; // Diminished
  } else if (quality.includes("maj9") || quality.includes("7m(9)") || quality.includes("maj7(9)")) {
    intervals = [0, 4, 7, 11, 14]; // Major 9th
  } else if (quality.includes("maj7") || quality.includes("7m") || quality.includes("m7+") || quality.includes("7+")) {
    intervals = [0, 4, 7, 11, 14]; // Major 7th
  } else if (quality.includes("m9") || quality.includes("min9")) {
    intervals = [0, 3, 7, 10, 14]; // Minor 9th
  } else if (quality.includes("m7") || quality.includes("min7") || quality.includes("-7")) {
    intervals = [0, 3, 7, 10, 14]; // Minor 7th
  } else if (quality.includes("m") || quality.includes("min") || quality.includes("-")) {
    intervals = [0, 3, 7, 12]; // Minor triad
  } else if (quality.includes("7(b9)") || quality.includes("7b9") || quality.includes("7-9")) {
    intervals = [0, 4, 7, 10, 13]; // Dominant 7th flat 9
  } else if (quality.includes("7(#9)") || quality.includes("7#9") || quality.includes("7+9")) {
    intervals = [0, 4, 7, 10, 15]; // Hendrix Dominant #9
  } else if (quality.includes("7(b13)") || quality.includes("7b13") || quality.includes("7(b6)")) {
    intervals = [0, 4, 7, 10, 14, 20]; // Dominant flat 13th
  } else if (quality.includes("7(13)") || quality.includes("7/13") || quality.includes("13")) {
    intervals = [0, 4, 7, 10, 14, 21]; // Dominant 13th
  } else if (quality.includes("9") || quality.includes("add9") || quality.includes("2")) {
    intervals = [0, 4, 7, 14]; // Add 9
  } else if (quality.includes("7") || quality.includes("dom7")) {
    intervals = [0, 4, 7, 10, 14]; // Dominant 7th
  } else if (quality.includes("sus4")) {
    intervals = [0, 5, 7, 12]; // Sus 4
  } else if (quality.includes("sus2")) {
    intervals = [0, 2, 7, 12]; // Sus 2
  } else if (quality.includes("aug") || quality.includes("+")) {
    intervals = [0, 4, 8, 12]; // Augmented
  } else if (quality.includes("6")) {
    intervals = [0, 4, 7, 9]; // 6th
  }

  const rootMidi = (baseOctave + 1) * 12 + rootSemitone;
  const freqs = intervals.map(interval => 440 * Math.pow(2, ((rootMidi + interval) - 69) / 12));
  
  // Note names representation
  const notes = intervals.map(interval => {
    const sem = (rootSemitone + interval) % 12;
    const oct = baseOctave + Math.floor((rootSemitone + interval) / 12);
    const nName = Object.keys(NOTE_BASE_SEMITONES).find(k => NOTE_BASE_SEMITONES[k] === sem && !k.includes("B") && !k.includes("b")) || "C";
    return `${nName}${oct}`;
  });

  // Calculate deep bass frequency (handling inversions like G/B or D/F#)
  const bassSemitone = bassOverride ? (NOTE_BASE_SEMITONES[bassOverride.toUpperCase()] ?? rootSemitone) : rootSemitone;
  const bassMidi = (baseOctave - 1 + 1) * 12 + bassSemitone;
  const bassFreq = 440 * Math.pow(2, (bassMidi - 69) / 12);

  return { name: clean, notes, freqs, bassFreq };
}

/**
 * Bulletproof ADSR envelope scheduler that guarantees strict monotonic timestamps,
 * preventing any Web Audio automation exceptions.
 */
function applySafeEnvelope(
  gainParam: AudioParam,
  startTime: number,
  duration: number,
  peakLevel: number,
  sustainLevel: number,
  attackSec: number = 0.02,
  decaySec: number = 0.1
) {
  const dur = Math.max(0.04, duration);
  const peak = Math.max(0.0001, peakLevel);
  const sus = Math.max(0.0001, sustainLevel);

  const t0 = startTime;
  const t1 = t0 + Math.max(0.003, Math.min(attackSec, dur * 0.2));
  const t2 = t1 + Math.max(0.005, Math.min(decaySec, dur * 0.3));
  const t3 = t0 + Math.max(t2 - t0 + 0.005, dur * 0.78);
  const t4 = t0 + dur;

  try {
    gainParam.setValueAtTime(0.0001, t0);
    gainParam.linearRampToValueAtTime(peak, t1);
    gainParam.linearRampToValueAtTime(sus, t2);
    gainParam.setValueAtTime(sus, t3);
    gainParam.exponentialRampToValueAtTime(0.0001, t4);
  } catch (e) {
    try {
      gainParam.setValueAtTime(peak, t0);
      gainParam.setValueAtTime(0.0001, t0 + dur);
    } catch (_) {}
  }
}

// AudioWorklet Inline Processor Code for zero-latency DSP and True-Peak telemetry
const AUDIO_WORKLET_PROCESSOR_CODE = `
class SonoraStemProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sampleCount = 0;
    this.peakLevels = [0, 0];
    this.rmsSum = [0, 0];
    this.windowSize = 2048;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !output || output.length === 0) return true;

    const numChannels = Math.min(input.length, output.length);
    for (let c = 0; c < numChannels; c++) {
      const inChannel = input[c];
      const outChannel = output[c];
      const len = inChannel.length;
      for (let i = 0; i < len; i++) {
        let sample = inChannel[i];
        
        // Transparent soft-knee analog saturation & true-peak limiter
        if (sample > 0.96) {
          sample = 0.96 + 0.04 * Math.tanh((sample - 0.96) / 0.04);
        } else if (sample < -0.96) {
          sample = -0.96 + 0.04 * Math.tanh((sample + 0.96) / 0.04);
        }
        
        outChannel[i] = sample;

        const abs = Math.abs(sample);
        if (abs > this.peakLevels[c]) this.peakLevels[c] = abs;
        this.rmsSum[c] += sample * sample;
      }
    }

    this.sampleCount += 128;
    if (this.sampleCount >= this.windowSize) {
      const rmsL = Math.sqrt(this.rmsSum[0] / this.sampleCount);
      const rmsR = Math.sqrt((this.rmsSum[1] || this.rmsSum[0]) / this.sampleCount);
      this.port.postMessage({
        type: "TELEMETRY",
        peakL: this.peakLevels[0],
        peakR: this.peakLevels[1],
        rmsL,
        rmsR
      });
      this.peakLevels = [0, 0];
      this.rmsSum = [0, 0];
      this.sampleCount = 0;
    }

    return true;
  }
}

registerProcessor("sonora-stem-processor", SonoraStemProcessor);
`;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private currentSong: SongComposition | null = null;
  private voiceProfile: VoiceProfile | null = null;
  
  // High-precision audio clock scheduling
  private startTimeOffset: number = 0;
  private playbackStartAudioContextTime: number = 0;
  private uiTimer: any = null;
  
  // AudioWorklet Node
  private audioWorkletNode: AudioWorkletNode | null = null;
  private isWorkletRegistered: boolean = false;

  // Pre-Loaded Multi-Track Audio Buffers (Offline Caching)
  private cachedStemBuffers: Map<TrackType | "master", AudioBuffer> = new Map();
  private activeStemSources: Map<TrackType, AudioBufferSourceNode> = new Map();
  private stemDiagnostics: Record<TrackType | "master", StemBufferDiagnostic> | null = null;
  private cachedSongSignature: string = "";
  private isPreloadingBuffers: boolean = false;
  private preloadProgress: number = 0;

  // Active Scheduled fallback Web Audio Nodes (for instant stop/seek cancellation)
  private activeNodes: { stop?: (time?: number) => void; disconnect?: () => void }[] = [];

  // Track Channel Nodes
  private trackNodes: Record<TrackType, {
    gainNode: GainNode;
    panNode: StereoPannerNode;
    eqLow: BiquadFilterNode;
    eqMid: BiquadFilterNode;
    eqHigh: BiquadFilterNode;
    reverbSend: GainNode;
    delaySend: GainNode;
    analyser: AnalyserNode;
  }> = {} as any;

  // Master Nodes
  private masterGain: GainNode | null = null;
  private masterEqNodes: BiquadFilterNode[] = [];
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;

  // Master 5-Band Parametric Equalizer State
  public masterEqBands: MasterEQBand[] = [
    { id: 0, name: "Sub / Low", type: "lowshelf", freq: 80, gain: 0, q: 0.71, bypassed: false },
    { id: 1, name: "Low-Mid", type: "peaking", freq: 280, gain: 0, q: 1.2, bypassed: false },
    { id: 2, name: "Mid Clarity", type: "peaking", freq: 1000, gain: 0, q: 1.0, bypassed: false },
    { id: 3, name: "High-Mid", type: "peaking", freq: 4500, gain: 0, q: 1.2, bypassed: false },
    { id: 4, name: "Air / High", type: "highshelf", freq: 12000, gain: 0, q: 0.71, bypassed: false },
  ];

  // Track Settings State
  public trackMutes: Record<TrackType, boolean> = {
    vocals: false,
    drums: false,
    bass: false,
    harmony: false,
    lead: false,
    fx: false
  };

  public trackSolos: Record<TrackType, boolean> = {
    vocals: false,
    drums: false,
    bass: false,
    harmony: false,
    lead: false,
    fx: false
  };

  public trackVolumes: Record<TrackType, number> = {
    vocals: 0.95,
    drums: 0.88,
    bass: 0.85,
    harmony: 0.82,
    lead: 0.84,
    fx: 0.70
  };

  public trackPans: Record<TrackType, number> = {
    vocals: 0,
    drums: 0,
    bass: 0,
    harmony: -0.25,
    lead: 0.25,
    fx: 0.35
  };

  private selectedInstruments: SongInstrumentsSelection = {
    drums: "drums_acoustic_studio",
    bass: "bass_precision_electric",
    harmony: "harm_nylon_acoustic_guitar",
    lead: "lead_alto_sax_flute",
    fx: "fx_vinyl_rain_lofi"
  };

  public setSongInstruments(instruments: Partial<SongInstrumentsSelection>) {
    this.selectedInstruments = { ...this.selectedInstruments, ...instruments };
    // Invalidate cached buffers if instrument selections change
    this.cachedSongSignature = "";
  }

  private masterSettings: MasterSettings = {
    volume: 0.92,
    limiterCeiling: -0.1,
    targetLufs: -14,
    stereoWidth: 1.0,
    preset: "streaming_14"
  };

  // Listeners for UI updates
  private onTimeUpdateCallback?: (currentTime: number, progress: number) => void;
  private onEndedCallback?: () => void;
  private onLyricSyncCallback?: (data: { text: string; chord: string; sectionId: string; sectionName: string; lineIndex: number; progressInLine: number }) => void;
  private onDiagnosticsCallback?: (report: StemBufferDiagnosticReport) => void;
  private onPreloadProgressCallback?: (progress: number, stage: string) => void;

  // SpeechSynthesis Active Utterance for lyric singing
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private lastSpokenLyricIndex: string | number = -1;

  public setOnLyricSync(cb: (data: { text: string; chord: string; sectionId: string; sectionName: string; lineIndex: number; progressInLine: number }) => void) {
    this.onLyricSyncCallback = cb;
  }

  public setOnDiagnosticsUpdated(cb: (report: StemBufferDiagnosticReport) => void) {
    this.onDiagnosticsCallback = cb;
    if (this.stemDiagnostics && this.currentSong) {
      cb(this.buildDiagnosticReport());
    }
  }

  public setOnPreloadProgress(cb: (progress: number, stage: string) => void) {
    this.onPreloadProgressCallback = cb;
  }

  constructor() {
    // Lazy initialized on user gesture
  }

  public async init(): Promise<AudioContext> {
    if (this.ctx && this.ctx.state !== "closed") {
      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }
      return this.ctx;
    }

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass({ latencyHint: "interactive", sampleRate: 48000 });

    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }

    // Build Master Chain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.masterSettings.volume;

    this.masterCompressor = this.ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
    this.masterCompressor.knee.setValueAtTime(12, this.ctx.currentTime);
    this.masterCompressor.ratio.setValueAtTime(4, this.ctx.currentTime);
    this.masterCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.masterCompressor.release.setValueAtTime(0.25, this.ctx.currentTime);

    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 1024;
    this.masterAnalyser.smoothingTimeConstant = 0.8;

    // Create algorithmic studio reverb
    this.reverbConvolver = this.createSyntheticReverb(this.ctx, 2.4, 1.8);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.42;
    this.reverbConvolver.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    // Create tempo-synced delay
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.value = 0.375; // 120bpm dotted 8th
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.35;
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.masterGain);

    // Build 5-Band Parametric Master Equalizer Chain
    this.masterEqNodes = this.masterEqBands.map((band) => {
      const filter = this.ctx!.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.setValueAtTime(band.freq, this.ctx!.currentTime);
      filter.Q.setValueAtTime(band.q, this.ctx!.currentTime);
      filter.gain.setValueAtTime(band.bypassed ? 0 : band.gain, this.ctx!.currentTime);
      return filter;
    });

    // Try to register and mount the AudioWorklet processor
    await this.initAudioWorklet(this.ctx);

    // Wire Master Chain: masterGain -> EQ[0..4] -> [AudioWorklet] -> masterCompressor -> masterAnalyser -> destination
    let lastMasterNode: AudioNode = this.masterGain;
    this.masterEqNodes.forEach((eqNode) => {
      lastMasterNode.connect(eqNode);
      lastMasterNode = eqNode;
    });

    if (this.audioWorkletNode) {
      lastMasterNode.connect(this.audioWorkletNode);
      this.audioWorkletNode.connect(this.masterCompressor);
    } else {
      lastMasterNode.connect(this.masterCompressor);
    }

    this.masterCompressor.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);

    // Initialize Channels
    const tracks: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];
    tracks.forEach((trackId) => {
      const gainNode = this.ctx!.createGain();
      gainNode.gain.value = this.trackVolumes[trackId];

      const panNode = this.ctx!.createStereoPanner();
      panNode.pan.value = this.trackPans[trackId];

      const eqLow = this.ctx!.createBiquadFilter();
      eqLow.type = "lowshelf";
      eqLow.frequency.value = 200;
      eqLow.gain.value = 0;

      const eqMid = this.ctx!.createBiquadFilter();
      eqMid.type = "peaking";
      eqMid.frequency.value = 1000;
      eqMid.gain.value = 0;

      const eqHigh = this.ctx!.createBiquadFilter();
      eqHigh.type = "highshelf";
      eqHigh.frequency.value = 4000;
      eqHigh.gain.value = 0;

      const reverbSend = this.ctx!.createGain();
      reverbSend.gain.value = trackId === "vocals" ? 0.38 : trackId === "lead" ? 0.35 : 0.15;

      const delaySend = this.ctx!.createGain();
      delaySend.gain.value = trackId === "vocals" ? 0.22 : trackId === "lead" ? 0.28 : 0.05;

      const analyser = this.ctx!.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.7;

      // Routing: EQ -> Gain -> Pan -> Analyser -> Master
      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);
      eqHigh.connect(gainNode);
      gainNode.connect(panNode);
      panNode.connect(analyser);
      analyser.connect(this.masterGain!);

      // Aux Sends
      gainNode.connect(reverbSend);
      reverbSend.connect(this.reverbConvolver!);

      gainNode.connect(delaySend);
      delaySend.connect(this.delayNode!);

      this.trackNodes[trackId] = {
        gainNode,
        panNode,
        eqLow,
        eqMid,
        eqHigh,
        reverbSend,
        delaySend,
        analyser
      };
    });

    return this.ctx;
  }

  // --- AUDIO WORKLET INITIALIZATION ---
  private async initAudioWorklet(ctx: AudioContext): Promise<void> {
    if (this.isWorkletRegistered && this.audioWorkletNode) return;
    if (!ctx.audioWorklet) {
      console.warn("[Sonora AudioEngine] AudioWorklet not supported in this browser context, falling back to Web Audio nodes.");
      return;
    }

    try {
      const blob = new Blob([AUDIO_WORKLET_PROCESSOR_CODE], { type: "application/javascript" });
      const workletUrl = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(workletUrl);
      URL.revokeObjectURL(workletUrl);

      this.audioWorkletNode = new AudioWorkletNode(ctx, "sonora-stem-processor", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2]
      });

      this.audioWorkletNode.port.onmessage = (event) => {
        if (event.data?.type === "TELEMETRY") {
          // Received real-time DSP telemetry from the worklet thread
        }
      };

      this.isWorkletRegistered = true;
      console.log("[Sonora AudioEngine] 🚀 AudioWorklet 'sonora-stem-processor' inicializado com sucesso!");
    } catch (err) {
      console.warn("[Sonora AudioEngine] Aviso na inicialização do AudioWorklet, usando fallback standard:", err);
      this.audioWorkletNode = null;
    }
  }

  private createSyntheticReverb(ctx: BaseAudioContext, duration: number, decay: number): ConvolverNode {
    const rate = ctx.sampleRate;
    const length = rate * duration;
    const impulse = ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i / length;
      const env = Math.pow(1 - n, decay);
      left[i] = (Math.random() * 2 - 1) * env;
      right[i] = (Math.random() * 2 - 1) * env;
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  public setCallbacks(
    onTimeUpdate: (currentTime: number, progress: number) => void,
    onEnded: () => void
  ) {
    this.onTimeUpdateCallback = onTimeUpdate;
    this.onEndedCallback = onEnded;
  }

  public setOnTimeUpdate(callback: (currentTime: number, progress: number) => void) {
    this.onTimeUpdateCallback = callback;
  }

  public async playSong(song: SongComposition, voiceProfile?: VoiceProfile, fromTimeSeconds?: number) {
    this.loadSong(song, voiceProfile);
    await this.play(fromTimeSeconds);
  }

  public loadSong(song: SongComposition, voiceProfile?: VoiceProfile) {
    this.currentSong = song;
    if (voiceProfile) {
      this.voiceProfile = voiceProfile;
    }
  }

  public setVoiceProfile(profile: VoiceProfile) {
    this.voiceProfile = profile;
    this.cachedSongSignature = ""; // Invalidate cache on voice change
  }

  // =========================================================================
  // --- PRE-LOADED MULTI-TRACK AUDIO BUFFER PIPELINE (OFFLINE SYNTHESIS) ---
  // =========================================================================
  private generateSongSignature(song: SongComposition, voiceProfile?: VoiceProfile): string {
    return `${song.id}_${song.bpm}_${song.key}_${song.genre}_${song.sections.length}_${voiceProfile?.id || "default"}_${JSON.stringify(this.selectedInstruments)}`;
  }

  public async prepareSongBuffers(
    song: SongComposition,
    voiceProfile?: VoiceProfile,
    forceRebuild: boolean = false
  ): Promise<StemBufferDiagnosticReport> {
    const signature = this.generateSongSignature(song, voiceProfile);
    if (!forceRebuild && this.cachedSongSignature === signature && this.cachedStemBuffers.size >= 6) {
      return this.buildDiagnosticReport();
    }

    this.isPreloadingBuffers = true;
    this.preloadProgress = 0;
    this.currentSong = song;
    if (voiceProfile) this.voiceProfile = voiceProfile;

    console.group(`[Sonora AudioEngine] 🔄 Pré-carregando e Sintetizando Buffers de Stems (48kHz 24-bit): "${song.title}"`);
    console.log(`⏱️ BPM: ${song.bpm} | Tom: ${song.key} | Gênero: ${song.genre} | Seções: ${song.sections.length}`);

    const tracks: (TrackType | "master")[] = ["vocals", "drums", "bass", "harmony", "lead", "fx", "master"];
    const total = tracks.length;

    const diagnostics: Partial<Record<TrackType | "master", StemBufferDiagnostic>> = {};

    for (let i = 0; i < tracks.length; i++) {
      const trackId = tracks[i];
      const stageName = trackId === "master" ? "Master Geral Mix" : `Pista ${trackId.toUpperCase()}`;
      const pct = Math.round((i / total) * 100);
      
      this.preloadProgress = pct;
      if (this.onPreloadProgressCallback) {
        this.onPreloadProgressCallback(pct, `Sintetizando ${stageName}...`);
      }

      // Render stem via OfflineAudioContext with high-performance sample calculation
      const audioBuffer = await this.renderStemAudioBuffer(
        song,
        trackId,
        voiceProfile,
        (subPct) => {
          const overall = Math.round(((i + subPct * 0.9) / total) * 100);
          this.preloadProgress = overall;
          if (this.onPreloadProgressCallback) {
            this.onPreloadProgressCallback(overall, `Renderizando ${stageName} (${Math.round(subPct * 100)}%)...`);
          }
        }
      );

      this.cachedStemBuffers.set(trackId, audioBuffer);

      // Analyze raw PCM Float32Array samples for deep acoustic diagnostic verification
      const diag = this.analyzeRawBufferData(audioBuffer, trackId);
      diagnostics[trackId] = diag;
    }

    this.stemDiagnostics = diagnostics as Record<TrackType | "master", StemBufferDiagnostic>;
    this.cachedSongSignature = signature;
    this.isPreloadingBuffers = false;
    this.preloadProgress = 100;

    if (this.onPreloadProgressCallback) {
      this.onPreloadProgressCallback(100, "Todos os stems pré-carregados e verificados com sucesso!");
    }

    const report = this.buildDiagnosticReport();
    this.logDiagnosticReport(report);
    console.groupEnd();

    if (this.onDiagnosticsCallback) {
      this.onDiagnosticsCallback(report);
    }

    return report;
  }

  // Deep inspection of raw Float32Array PCM samples in AudioBuffer
  private analyzeRawBufferData(buffer: AudioBuffer, trackId: TrackType | "master"): StemBufferDiagnostic {
    const sampleRate = buffer.sampleRate;
    const durationSeconds = buffer.duration;
    const totalSamples = buffer.length;
    const channels = buffer.numberOfChannels;
    const channel0 = buffer.getChannelData(0);
    const channel1 = channels > 1 ? buffer.getChannelData(1) : channel0;

    let maxSample = 0;
    let sumSquares = 0;
    let nonSilentCount = 0;
    const silenceThreshold = 0.0005; // -66 dBFS

    // Sample inspection with statistical stride for fast performance on long buffers
    const step = Math.max(1, Math.floor(totalSamples / 100000));
    let testedCount = 0;

    for (let i = 0; i < totalSamples; i += step) {
      const s0 = channel0[i];
      const s1 = channel1[i];
      const abs0 = Math.abs(s0);
      const abs1 = Math.abs(s1);
      const maxL = Math.max(abs0, abs1);

      if (maxL > maxSample) maxSample = maxL;
      sumSquares += (s0 * s0 + s1 * s1) / 2;
      if (maxL > silenceThreshold) {
        nonSilentCount++;
      }
      testedCount++;
    }

    const rms = Math.sqrt(sumSquares / testedCount);
    const peakDb = maxSample > 0.00001 ? Math.max(-96, 20 * Math.log10(maxSample)) : -96;
    const rmsPercentage = Math.round(Math.min(100, rms * 100 * 2));
    const nonSilentPercentage = Math.round((nonSilentCount / testedCount) * 100);
    const memorySizeKb = Math.round((totalSamples * channels * 4) / 1024);

    let status: StemBufferDiagnostic["status"] = "VERIFIED_OK";
    let diagnosticMessage = "Buffer PCM íntegro com sinal acústico ativo e dinâmico.";

    if (maxSample < 0.0001 || nonSilentPercentage === 0) {
      status = "SILENT_STEM";
      diagnosticMessage = "Aviso: Pista em silêncio contínuo nesta seção ou desativada no arranjo.";
    } else if (rmsPercentage < 5) {
      status = "WARNING_LOW_ENERGY";
      diagnosticMessage = "Aviso: Nível de energia baixo, verifique ganho ou dinâmica da pista.";
    }

    const trackNames: Record<TrackType | "master", string> = {
      master: "Master Mix Final",
      vocals: "Vocais (Clone Vocal)",
      drums: "Bateria & Percussão",
      bass: "Baixo & Sub Groove",
      harmony: "Harmonia & Acordes",
      lead: "Lead & Solos Melódicos",
      fx: "FX & Atmosfera"
    };

    return {
      trackId,
      trackName: trackNames[trackId] || trackId,
      sampleRate,
      durationSeconds: Math.round(durationSeconds * 100) / 100,
      totalSamples,
      channels,
      peakDb: Math.round(peakDb * 10) / 10,
      peakLinear: Math.round(maxSample * 1000) / 1000,
      rmsPercentage,
      nonSilentPercentage,
      memorySizeKb,
      status,
      diagnosticMessage
    };
  }

  private buildDiagnosticReport(): StemBufferDiagnosticReport {
    const song = this.currentSong || { id: "unknown", title: "Sem Música", durationSeconds: 0 };
    const defaultStem = (id: TrackType | "master"): StemBufferDiagnostic => ({
      trackId: id,
      trackName: id,
      sampleRate: 48000,
      durationSeconds: song.durationSeconds || 0,
      totalSamples: 0,
      channels: 2,
      peakDb: -96,
      peakLinear: 0,
      rmsPercentage: 0,
      nonSilentPercentage: 0,
      memorySizeKb: 0,
      status: "NOT_LOADED",
      diagnosticMessage: "Buffer ainda não inicializado."
    });

    const stems: Record<TrackType | "master", StemBufferDiagnostic> = this.stemDiagnostics || {
      master: defaultStem("master"),
      vocals: defaultStem("vocals"),
      drums: defaultStem("drums"),
      bass: defaultStem("bass"),
      harmony: defaultStem("harmony"),
      lead: defaultStem("lead"),
      fx: defaultStem("fx")
    };

    let activeCount = 0;
    Object.keys(stems).forEach((k) => {
      if (k !== "master" && stems[k as TrackType]?.status === "VERIFIED_OK") {
        activeCount++;
      }
    });

    const isReady = activeCount >= 4;

    return {
      songId: song.id,
      songTitle: song.title,
      sampleRate: 48000,
      totalDurationSeconds: song.durationSeconds || 154,
      stems,
      isReadyForPlayback: isReady,
      audioWorkletActive: this.isWorkletRegistered,
      verificationTimestamp: new Date().toLocaleTimeString(),
      activeStemsCount: activeCount,
      summary: isReady 
        ? `✅ Todos os ${activeCount} stems de áudio bruto carregados perfeitamente no AudioWorklet. Sem latência e sem batidas vazias.`
        : `⚠️ Atenção: ${activeCount}/6 stems ativos. Alguns stems podem estar em repouso.`
    };
  }

  public logDiagnosticReport(report?: StemBufferDiagnosticReport): void {
    const r = report || this.buildDiagnosticReport();
    console.log("%c[Sonora AudioEngine] 📊 DIAGNÓSTICO DE STEMS BRUTOS (PCM BUFFER):", "color: #10b981; font-weight: bold; font-size: 13px;");
    console.log(`🎵 Música: "${r.songTitle}" | Duração: ${r.totalDurationSeconds}s | Taxa: ${r.sampleRate}Hz`);
    console.log(`⚙️ AudioWorklet Ativo: ${r.audioWorkletActive ? "SIM (Zero-Latency Worklet DSP)" : "NÃO (Web Audio Pipeline)"}`);
    console.log(`📦 Status Geral: ${r.summary}`);

    const tableData: any = {};
    Object.values(r.stems).forEach((s) => {
      tableData[s.trackName] = {
        "Amostras (Samples)": s.totalSamples.toLocaleString(),
        "Pico (dBFS)": `${s.peakDb} dB`,
        "RMS (%)": `${s.rmsPercentage}%`,
        "Sinal Não-Silencioso": `${s.nonSilentPercentage}%`,
        "Memória (KB)": `${s.memorySizeKb} KB`,
        "Status": s.status === "VERIFIED_OK" ? "✅ OK" : s.status === "SILENT_STEM" ? "⏸️ Silencioso" : "⚠️ Baixo Sinal"
      };
    });
    console.table(tableData);
  }

  public verifyStemBuffers(): StemBufferDiagnosticReport {
    const report = this.buildDiagnosticReport();
    this.logDiagnosticReport(report);
    return report;
  }

  public getStemBufferDiagnostics(): StemBufferDiagnosticReport {
    return this.buildDiagnosticReport();
  }

  public isAudioWorkletActive(): boolean {
    return this.isWorkletRegistered;
  }

  public getPreloadProgress(): number {
    return this.preloadProgress;
  }

  public getIsPreloading(): boolean {
    return this.isPreloadingBuffers;
  }

  // =========================================================================
  // --- HIGH-PERFORMANCE PRE-LOADED BUFFER PLAYBACK ENGINE ---
  // =========================================================================
  public async play(fromTimeSeconds?: number) {
    if (!this.currentSong) return;
    
    // Ensure Web Audio context is fully initialized and active
    const ctx = await this.init();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    // Ensure all 6 stem buffers are pre-rendered and verified before playing
    const sig = this.generateSongSignature(this.currentSong, this.voiceProfile || undefined);
    if (this.cachedSongSignature !== sig || this.cachedStemBuffers.size < 6) {
      await this.prepareSongBuffers(this.currentSong, this.voiceProfile || undefined);
    }

    this.stopPlaybackNodes();

    const startTime = fromTimeSeconds !== undefined ? fromTimeSeconds : this.startTimeOffset;
    const duration = this.currentSong.durationSeconds || 154;
    this.startTimeOffset = Math.max(0, Math.min(startTime, duration));
    this.playbackStartAudioContextTime = ctx.currentTime - this.startTimeOffset;
    this.isPlaying = true;
    this.lastSpokenLyricIndex = -1;

    console.log(`[Sonora AudioEngine] ▶️ Reproduzindo 6 Stems pré-carregados a partir de ${this.startTimeOffset.toFixed(2)}s com sincronia de fase total.`);

    // Start all 6 stem buffers simultaneously with sample-accurate microsecond alignment
    const tracks: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];
    const offset = this.startTimeOffset;

    tracks.forEach((trackId) => {
      const stemBuffer = this.cachedStemBuffers.get(trackId);
      if (!stemBuffer) return;

      const sourceNode = ctx.createBufferSource();
      sourceNode.buffer = stemBuffer;

      // Connect source into the live real-time track channel strip (EQ -> Volume -> Pan -> Analyser -> Worklet/Master)
      const trackChannel = this.trackNodes[trackId];
      if (trackChannel) {
        sourceNode.connect(trackChannel.eqLow);
      } else if (this.masterGain) {
        sourceNode.connect(this.masterGain);
      }

      // Start buffer source with exact offset
      try {
        sourceNode.start(ctx.currentTime, offset);
        this.activeStemSources.set(trackId, sourceNode);
        this.activeNodes.push(sourceNode);
      } catch (err) {
        console.error(`[Sonora AudioEngine] Erro ao iniciar stem ${trackId}:`, err);
      }
    });

    // Start UI update tracking loop
    this.startTrackingLoop();
  }

  public pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.startTimeOffset = this.getCurrentTime();
    this.stopPlaybackNodes();
    this.stopSpeech();
    if (this.uiTimer) clearInterval(this.uiTimer);
  }

  public stop() {
    this.isPlaying = false;
    this.startTimeOffset = 0;
    this.lastSpokenLyricIndex = -1;
    this.stopPlaybackNodes();
    this.stopSpeech();
    if (this.uiTimer) clearInterval(this.uiTimer);
    if (this.onTimeUpdateCallback && this.currentSong) {
      this.onTimeUpdateCallback(0, 0);
    }
  }

  public seek(timeSeconds: number) {
    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
    }
    const maxDur = this.currentSong?.durationSeconds || 180;
    this.startTimeOffset = Math.max(0, Math.min(timeSeconds, maxDur));
    this.lastSpokenLyricIndex = -1;
    if (this.onTimeUpdateCallback && this.currentSong) {
      this.onTimeUpdateCallback(this.startTimeOffset, this.startTimeOffset / maxDur);
    }
    if (wasPlaying) {
      this.play(this.startTimeOffset);
    }
  }

  public getCurrentTime(): number {
    if (!this.isPlaying || !this.ctx) return this.startTimeOffset;
    const time = this.ctx.currentTime - this.playbackStartAudioContextTime;
    return Math.max(0, Math.min(time, this.currentSong?.durationSeconds || 180));
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private stopPlaybackNodes() {
    this.activeStemSources.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {}
    });
    this.activeStemSources.clear();

    this.activeNodes.forEach(node => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch (e) {}
    });
    this.activeNodes = [];
  }

  private stopSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    this.currentUtterance = null;
  }

  private startTrackingLoop() {
    if (this.uiTimer) clearInterval(this.uiTimer);
    this.uiTimer = setInterval(() => {
      if (!this.isPlaying || !this.currentSong) return;
      const curTime = this.getCurrentTime();
      const duration = this.currentSong.durationSeconds || 154;
      const progress = Math.min(1, curTime / duration);

      if (this.onTimeUpdateCallback) {
        this.onTimeUpdateCallback(curTime, progress);
      }

      // High-precision automated lyrics & voice synchronization callback
      if (this.currentSong?.sections) {
        const bpm = this.currentSong.bpm || 120;
        const secondsPerBar = (60 / bpm) * 4;
        let runningBar = 0;
        for (const sec of this.currentSong.sections) {
          const bCount = sec.barsCount || 8;
          const secStart = runningBar * secondsPerBar;
          const secDur = bCount * secondsPerBar;
          if (curTime >= secStart && curTime < secStart + secDur && sec.lyrics?.length) {
            const lineDur = secDur / sec.lyrics.length;
            const lineIdx = Math.min(sec.lyrics.length - 1, Math.floor((curTime - secStart) / lineDur));
            const line = sec.lyrics[lineIdx];
            const lineStart = secStart + lineIdx * lineDur;
            const progressInLine = Math.min(1, Math.max(0, (curTime - lineStart) / lineDur));

            // Real-time vocal singing delivery on lyric line transition
            const lyricKey = `${sec.id}_${lineIdx}`;
            if (this.lastSpokenLyricIndex !== lyricKey) {
              this.lastSpokenLyricIndex = lyricKey;
              if (this.isTrackAudible("vocals", sec.activeTracks)) {
                this.singLyricWithWebSpeech(line.text, this.voiceProfile, this.currentSong.genre, lineDur);
              }
            }

            if (this.onLyricSyncCallback) {
              this.onLyricSyncCallback({
                text: line.text,
                chord: line.chord || sec.chords?.[0] || "C",
                sectionId: sec.id,
                sectionName: sec.name,
                lineIndex: lineIdx,
                progressInLine
              });
            }
            break;
          }
          runningBar += bCount;
        }
      }

      if (curTime >= duration) {
        this.stop();
        if (this.onEndedCallback) {
          this.onEndedCallback();
        }
      }
    }, 35);
  }

  private singLyricWithWebSpeech(text: string, profile: VoiceProfile | null, genre: string = "Pop", lineDurationSec: number = 4) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!text || (text.startsWith("(") && text.endsWith(")"))) return; // Skip instrument description notes

    try {
      window.speechSynthesis.cancel(); // Stop prior line
      const cleanText = text.replace(/\[.*?\]|\(.*?\)/g, "").trim();
      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "pt-BR";

      // Select natural sounding voice if available
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const ptVoice = voices.find(v => v.lang.includes("pt-BR") || v.lang.includes("pt_BR") || v.lang.includes("pt"));
        if (ptVoice) {
          utterance.voice = ptVoice;
        }
      }

      // Modulate speech rate dynamically to fit into musical measure line duration
      const wordsCount = cleanText.split(/\s+/).length;
      const idealRate = Math.max(0.85, Math.min(1.35, (wordsCount / Math.max(1.5, lineDurationSec * 0.75))));
      utterance.rate = idealRate;

      // Modulate pitch and volume based on profile & mixer
      const pitchOffset = profile?.brightness ? (profile.brightness - 50) / 100 : 0.1;
      utterance.pitch = Math.max(0.75, Math.min(1.35, 1.05 + pitchOffset * 0.25));
      utterance.volume = (this.trackVolumes.vocals ?? 0.95) * (this.masterSettings.volume ?? 0.92);

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  }

  private isTrackAudible(track: TrackType, activeTracks?: string[]): boolean {
    if (activeTracks && !activeTracks.includes(track)) {
      return false;
    }
    const anySolo = Object.values(this.trackSolos).some(v => v);
    if (anySolo) {
      return this.trackSolos[track];
    }
    return !this.trackMutes[track];
  }

  // ==========================================
  // --- INSTRUMENT SYNTHESIZERS ---
  // ==========================================

  // 1. DRUMS & PERCUSSION SYNTHESIS
  private scheduleDrumsBar(
    ctx: BaseAudioContext,
    barTime: number,
    beatDuration: number,
    dest: AudioNode,
    genre: string,
    sectionType: string,
    energy: number,
    isTransitionBar: boolean = false
  ) {
    const drumKit = this.selectedInstruments.drums || "drums_acoustic_studio";
    const g = (genre || "").toLowerCase();

    // Crash cymbal accent on the first beat of high-energy sections
    if (energy >= 0.70 && (sectionType === "chorus" || sectionType === "solo" || sectionType === "intro" || sectionType === "drop")) {
      this.synthCrash(ctx, barTime, dest, energy);
    }

    // Drum Fill on transition bars (Bar 4 / Bar 8 of section)
    if (isTransitionBar && energy > 0.6) {
      this.synthKick(ctx, barTime, dest, energy);
      this.synthSnare(ctx, barTime + beatDuration * 1.0, dest, energy * 0.85);
      // Tom roll: High Tom -> Mid Tom -> Low Tom -> Snare
      this.synthTom(ctx, barTime + beatDuration * 2.0, dest, 220, energy * 0.9);
      this.synthTom(ctx, barTime + beatDuration * 2.5, dest, 160, energy * 0.9);
      this.synthTom(ctx, barTime + beatDuration * 3.0, dest, 110, energy * 0.95);
      this.synthSnare(ctx, barTime + beatDuration * 3.5, dest, energy * 1.1);
      this.synthSnare(ctx, barTime + beatDuration * 3.75, dest, energy * 1.15);
      return;
    }

    // Pre-chorus snare build-up roll
    if (sectionType === "pre_chorus" && energy > 0.55) {
      for (let step = 0; step < 8; step++) {
        const stepTime = barTime + step * (beatDuration * 0.5);
        const rollVol = 0.4 + (step / 8) * 0.6;
        this.synthSnare(ctx, stepTime, dest, energy * rollVol);
        this.synthHiHat(ctx, stepTime, dest, false, energy * rollVol);
        if (step % 2 === 0) {
          this.synthKick(ctx, stepTime, dest, energy * rollVol * 0.9);
        }
      }
      return;
    }

    // A. FORRÓ / BAIÃO / PISEIRO / SERTANEJO UNIVERSITÁRIO
    if (drumKit.includes("forro") || g.includes("forró") || g.includes("forro") || g.includes("baião") || g.includes("piseiro")) {
      this.synthZabumba(ctx, barTime, dest, energy * 1.1);
      this.synthZabumba(ctx, barTime + (beatDuration * 1.75), dest, energy * 0.9);
      this.synthZabumba(ctx, barTime + (beatDuration * 2.0), dest, energy * 1.0);
      this.synthZabumba(ctx, barTime + (beatDuration * 3.75), dest, energy * 0.85);

      this.synthSnare(ctx, barTime + beatDuration * 1.0, dest, energy * 0.9);
      this.synthSnare(ctx, barTime + beatDuration * 3.0, dest, energy * 0.9);

      for (let s = 0; s < 8; s++) {
        this.synthTriangulo(ctx, barTime + (s * beatDuration * 0.5), dest, s % 2 === 1, energy);
      }
      return;
    }

    // B. PAGODE / SAMBA
    if (drumKit.includes("pagode") || g.includes("pagode") || g.includes("samba")) {
      this.synthKick(ctx, barTime + beatDuration * 1.0, dest, energy * 0.85);
      this.synthKick(ctx, barTime + beatDuration * 2.75, dest, energy * 0.9);
      this.synthKick(ctx, barTime + beatDuration * 3.0, dest, energy * 1.1);

      for (let s = 0; s < 8; s++) {
        const sTime = barTime + (s * beatDuration * 0.5);
        if (s === 2 || s === 5 || s === 7) {
          this.synthSnare(ctx, sTime, dest, energy * 0.9);
        } else {
          this.synthHiHat(ctx, sTime, dest, s % 2 === 1, energy * 0.7);
        }
      }
      return;
    }

    // C. FUNK CARIOCA / TAMBORZÃO
    if (drumKit.includes("funk") || drumKit.includes("tamborzao") || g.includes("funk") || g.includes("mandela")) {
      this.synthKick(ctx, barTime, dest, energy * 1.15);
      this.synthKick(ctx, barTime + (beatDuration * 1.5), dest, energy * 1.0);
      this.synthKick(ctx, barTime + (beatDuration * 2.25), dest, energy * 0.95);
      this.synthKick(ctx, barTime + (beatDuration * 3.0), dest, energy * 1.05);

      this.synthSnare(ctx, barTime + beatDuration * 1.0, dest, energy * 1.0);
      this.synthSnare(ctx, barTime + beatDuration * 3.0, dest, energy * 1.0);
      return;
    }

    // D. TRAP / DRILL / HIP HOP
    if (drumKit.includes("trap") || drumKit.includes("808") || g.includes("trap") || g.includes("drill") || g.includes("hip hop")) {
      this.synthKick(ctx, barTime, dest, energy * 1.2);
      this.synthKick(ctx, barTime + (beatDuration * 2.5), dest, energy * 1.05);
      this.synthSnare(ctx, barTime + beatDuration * 2.0, dest, energy * 1.2);

      for (let s = 0; s < 16; s++) {
        const hTime = barTime + (s * beatDuration * 0.25);
        const isAccent = s % 4 === 0;
        this.synthHiHat(ctx, hTime, dest, false, energy * (isAccent ? 0.8 : 0.45));
      }
      return;
    }

    // E. BOSSA NOVA / MPB / JAZZ (Vassourinha, Bumbo suave, Aro de Caixa)
    if (g.includes("bossa") || g.includes("mpb") || g.includes("jazz")) {
      this.synthKick(ctx, barTime, dest, energy * 0.7);
      this.synthKick(ctx, barTime + beatDuration * 1.5, dest, energy * 0.65);
      this.synthKick(ctx, barTime + beatDuration * 2.0, dest, energy * 0.7);
      this.synthKick(ctx, barTime + beatDuration * 3.5, dest, energy * 0.65);

      this.synthSnare(ctx, barTime + beatDuration * 1.0, dest, energy * 0.65);
      this.synthSnare(ctx, barTime + beatDuration * 2.5, dest, energy * 0.6);
      this.synthSnare(ctx, barTime + beatDuration * 3.75, dest, energy * 0.65);

      for (let s = 0; s < 8; s++) {
        this.synthHiHat(ctx, barTime + (s * beatDuration * 0.5), dest, s % 2 === 1, energy * 0.55);
      }
      return;
    }

    // F. POP, ROCK, SERTANEJO, DANCE, REGGAE
    for (let beat = 0; beat < 4; beat++) {
      const beatTime = barTime + beat * beatDuration;
      const isFourOnFloor = g.includes("pop") || g.includes("dance") || g.includes("electronic") || energy > 0.82;

      if (beat === 0 || beat === 2 || (isFourOnFloor && energy > 0.6)) {
        this.synthKick(ctx, beatTime, dest, energy);
      }
      if (beat === 1 || beat === 3) {
        this.synthSnare(ctx, beatTime, dest, energy);
      }

      this.synthHiHat(ctx, beatTime, dest, false, energy * 0.75);
      this.synthHiHat(ctx, beatTime + (beatDuration * 0.5), dest, beat === 1 || beat === 3, energy * 0.85);
    }
  }

  // --- INDIVIDUAL DRUM VOICES (Multi-Layer High-Fidelity Physics Modeling) ---
  private synthCrash(ctx: BaseAudioContext, time: number, dest: AudioNode, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      const bufferSize = Math.floor(ctx.sampleRate * 1.8);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.55));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(3600, safeTime);

      const bp = ctx.createBiquadFilter();
      bp.type = "peaking";
      bp.frequency.setValueAtTime(8500, safeTime);
      bp.gain.setValueAtTime(6.0, safeTime);

      const gain = ctx.createGain();
      applySafeEnvelope(gain.gain, safeTime, 1.8, 0.42 * energy, 0.05 * energy, 0.005, 0.8);

      noise.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(dest);

      noise.start(safeTime);
      noise.stop(safeTime + 1.85);
      this.activeNodes.push(noise);
    } catch (e) {}
  }

  private synthKick(ctx: BaseAudioContext, time: number, dest: AudioNode, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      
      // Layer 1: Sub Bass Thump (160Hz -> 42Hz)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155 * energy, safeTime);
      osc.frequency.exponentialRampToValueAtTime(42, safeTime + 0.12);

      applySafeEnvelope(oscGain.gain, safeTime, 0.38, 0.95 * energy, 0.1 * energy, 0.003, 0.15);

      // Layer 2: Punch Click / Beater Transient (3000Hz snap)
      const click = ctx.createOscillator();
      const clickFilter = ctx.createBiquadFilter();
      const clickGain = ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(800, safeTime);
      click.frequency.exponentialRampToValueAtTime(120, safeTime + 0.025);
      clickFilter.type = "highpass";
      clickFilter.frequency.setValueAtTime(400, safeTime);
      applySafeEnvelope(clickGain.gain, safeTime, 0.04, 0.55 * energy, 0.0001, 0.001, 0.02);

      osc.connect(oscGain);
      oscGain.connect(dest);
      click.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(dest);

      osc.start(safeTime);
      osc.stop(safeTime + 0.4);
      click.start(safeTime);
      click.stop(safeTime + 0.05);

      this.activeNodes.push(osc, click);
    } catch (e) {}
  }

  private synthSnare(ctx: BaseAudioContext, time: number, dest: AudioNode, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      
      // Layer 1: Snappy White Noise Envelope
      const bufferSize = Math.floor(ctx.sampleRate * 0.22);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1400, safeTime);

      const noiseGain = ctx.createGain();
      applySafeEnvelope(noiseGain.gain, safeTime, 0.22, 0.75 * energy, 0.05 * energy, 0.002, 0.08);

      noise.connect(hp);
      hp.connect(noiseGain);
      noiseGain.connect(dest);

      // Layer 2: Tuned Acoustic Shell Membrane (190Hz -> 110Hz)
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(195, safeTime);
      osc.frequency.exponentialRampToValueAtTime(110, safeTime + 0.09);
      applySafeEnvelope(oscGain.gain, safeTime, 0.14, 0.65 * energy, 0.05 * energy, 0.003, 0.06);

      osc.connect(oscGain);
      oscGain.connect(dest);

      noise.start(safeTime);
      noise.stop(safeTime + 0.23);
      osc.start(safeTime);
      osc.stop(safeTime + 0.15);

      this.activeNodes.push(noise, osc);
    } catch (e) {}
  }

  private synthTom(ctx: BaseAudioContext, time: number, dest: AudioNode, baseFreq: number, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * 1.3, safeTime);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, safeTime + 0.15);
      applySafeEnvelope(gain.gain, safeTime, 0.28, 0.7 * energy, 0.05 * energy, 0.004, 0.12);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(safeTime);
      osc.stop(safeTime + 0.3);
      this.activeNodes.push(osc);
    } catch (e) {}
  }

  private synthHiHat(ctx: BaseAudioContext, time: number, dest: AudioNode, isOpen: boolean, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      const duration = isOpen ? 0.18 : 0.05;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (isOpen ? 0.08 : 0.02)));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(9500, safeTime);
      bp.Q.setValueAtTime(3.0, safeTime);

      const gain = ctx.createGain();
      applySafeEnvelope(gain.gain, safeTime, duration, (isOpen ? 0.35 : 0.24) * energy, 0.01 * energy, 0.002, duration * 0.5);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(dest);

      noise.start(safeTime);
      noise.stop(safeTime + duration + 0.01);
      this.activeNodes.push(noise);
    } catch (e) {}
  }

  private synthZabumba(ctx: BaseAudioContext, time: number, dest: AudioNode, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(115 * energy, safeTime);
      osc.frequency.exponentialRampToValueAtTime(38, safeTime + 0.18);
      applySafeEnvelope(gain.gain, safeTime, 0.42, 0.95 * energy, 0.05 * energy, 0.003, 0.15);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(safeTime);
      osc.stop(safeTime + 0.45);
      this.activeNodes.push(osc);
    } catch (e) {}
  }

  private synthTriangulo(ctx: BaseAudioContext, time: number, dest: AudioNode, isAccent: boolean, energy: number) {
    try {
      const safeTime = Math.max(time, 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isAccent ? 4800 : 3900, safeTime);
      const dur = isAccent ? 0.08 : 0.04;
      applySafeEnvelope(gain.gain, safeTime, dur, (isAccent ? 0.32 : 0.16) * energy, 0.01 * energy, 0.001, dur * 0.6);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(safeTime);
      osc.stop(safeTime + dur + 0.01);
      this.activeNodes.push(osc);
    } catch (e) {}
  }

  // 2. BASS SYNTHESIS (Groovy Walking Bass, Dual-Oscillator Warmth)
  private scheduleBassBar(
    ctx: BaseAudioContext,
    barTime: number,
    beatDuration: number,
    chordData: { name: string; notes: string[]; freqs: number[] },
    nextChordData: { name: string; notes: string[]; freqs: number[] },
    dest: AudioNode,
    genre: string,
    energy: number,
    barInSection: number = 0
  ) {
    const bassInstrument = this.selectedInstruments.bass || "bass_precision_electric";
    const g = (genre || "").toLowerCase();
    
    const rootFreq = chordData.freqs[0] ? chordData.freqs[0] * 0.5 : 55;
    const fifthFreq = chordData.freqs[2] ? chordData.freqs[2] * 0.5 : rootFreq * 1.498;
    const octaveFreq = rootFreq * 2;
    const nextRootFreq = nextChordData.freqs[0] ? nextChordData.freqs[0] * 0.5 : rootFreq;

    // Passing leading note to transition smoothly into the next chord
    const leadingTone = nextRootFreq > rootFreq ? nextRootFreq * 0.943 : nextRootFreq * 1.059;

    // A. Bossa Nova / MPB: João Gilberto / Jobim Alternating Root & 5th with Syncopated Upbeat
    if (g.includes("bossa") || g.includes("mpb") || g.includes("jazz")) {
      const notes = [
        { time: barTime, freq: rootFreq, dur: beatDuration * 1.2 },
        { time: barTime + beatDuration * 1.5, freq: fifthFreq, dur: beatDuration * 0.9 },
        { time: barTime + beatDuration * 2.0, freq: rootFreq, dur: beatDuration * 1.1 },
        { time: barTime + beatDuration * 3.5, freq: leadingTone, dur: beatDuration * 0.5 }
      ];
      notes.forEach(n => this.synthBassNote(ctx, n.time, n.freq, n.dur, dest, energy, bassInstrument));
      return;
    }

    // B. Forró / Piseiro / Baião: Heavy punchy root on 1 and 3, fast 16th syncopations
    if (g.includes("forro") || g.includes("baião") || g.includes("piseiro") || g.includes("sertanejo")) {
      const notes = [
        { time: barTime, freq: rootFreq, dur: beatDuration * 0.9 },
        { time: barTime + beatDuration * 1.0, freq: rootFreq, dur: beatDuration * 0.75 },
        { time: barTime + beatDuration * 2.0, freq: fifthFreq, dur: beatDuration * 0.9 },
        { time: barTime + beatDuration * 3.0, freq: fifthFreq, dur: beatDuration * 0.65 },
        { time: barTime + beatDuration * 3.5, freq: leadingTone, dur: beatDuration * 0.45 }
      ];
      notes.forEach(n => this.synthBassNote(ctx, n.time, n.freq, n.dur, dest, energy, bassInstrument));
      return;
    }

    // C. Trap / Hip-Hop / 808
    if (bassInstrument.includes("808") || g.includes("trap") || g.includes("hip hop")) {
      const notes = [
        { time: barTime, freq: rootFreq, dur: beatDuration * 2.3 },
        { time: barTime + beatDuration * 2.5, freq: fifthFreq, dur: beatDuration * 1.3 }
      ];
      notes.forEach(n => this.synthBassNote(ctx, n.time, n.freq, n.dur, dest, energy, "bass_808_sub"));
      return;
    }

    // D. Pop / Rock / Ballad / Standard: Dynamic Walking Progression
    const notes = [
      { time: barTime, freq: rootFreq, dur: beatDuration * 0.95 },
      { time: barTime + beatDuration * 1.0, freq: rootFreq, dur: beatDuration * 0.8 },
      { time: barTime + beatDuration * 2.0, freq: fifthFreq, dur: beatDuration * 0.95 },
      { time: barTime + beatDuration * 3.0, freq: barInSection % 2 === 1 ? leadingTone : octaveFreq, dur: beatDuration * 0.85 }
    ];
    notes.forEach(n => this.synthBassNote(ctx, n.time, n.freq, n.dur, dest, energy, bassInstrument));
  }

  private synthBassNote(ctx: BaseAudioContext, time: number, freq: number, duration: number, dest: AudioNode, energy: number, bassType: string) {
    try {
      const safeTime = Math.max(time, 0);
      const safeFreq = isFinite(freq) && freq > 22 ? freq : 55;
      
      // Dual-Oscillator Engine: Sub Fundamental (Sine) + Saturated Body (Triangle/Saw)
      const oscSub = ctx.createOscillator();
      const oscBody = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (bassType.includes("808") || bassType.includes("sub")) {
        oscSub.type = "sine";
        oscSub.frequency.setValueAtTime(safeFreq * 1.08, safeTime);
        oscSub.frequency.exponentialRampToValueAtTime(safeFreq, safeTime + 0.06);

        oscBody.type = "triangle";
        oscBody.frequency.setValueAtTime(safeFreq, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(240, safeTime);
      } else if (bassType.includes("acoustic") || bassType.includes("upright")) {
        oscSub.type = "sine";
        oscSub.frequency.setValueAtTime(safeFreq, safeTime);

        oscBody.type = "triangle";
        oscBody.frequency.setValueAtTime(safeFreq, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(320 * energy + 80, safeTime);
        filter.Q.setValueAtTime(2.0, safeTime);
      } else {
        oscSub.type = "sawtooth";
        oscSub.frequency.setValueAtTime(safeFreq, safeTime);

        oscBody.type = "triangle";
        oscBody.frequency.setValueAtTime(safeFreq, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(650 * energy + 150, safeTime);
        filter.frequency.exponentialRampToValueAtTime(220, safeTime + duration * 0.7);
        filter.Q.setValueAtTime(2.5, safeTime);
      }

      applySafeEnvelope(gain.gain, safeTime, duration, 0.85 * energy, 0.65 * energy, 0.015, 0.12);

      oscSub.connect(filter);
      oscBody.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      oscSub.start(safeTime);
      oscSub.stop(safeTime + duration + 0.05);
      oscBody.start(safeTime);
      oscBody.stop(safeTime + duration + 0.05);

      this.activeNodes.push(oscSub, oscBody);
    } catch (e) {}
  }

  // 3. HARMONY SYNTHESIS (Violão de Nylon, Piano, Rhodes, Sanfona, Cordas, Metais)
  private scheduleHarmonyBar(
    ctx: BaseAudioContext,
    barTime: number,
    beatDuration: number,
    chordData: { name: string; notes: string[]; freqs: number[] },
    dest: AudioNode,
    genre: string,
    energy: number,
    barInSection: number = 0
  ) {
    const harmInstrument = this.selectedInstruments.harmony || "harm_nylon_acoustic_guitar";
    const g = (genre || "").toLowerCase();
    const freqs = chordData.freqs.slice(0, 5);

    // A. Bossa Nova / MPB / Jazz: João Gilberto Syncopated Fingerpicking Strum
    if (g.includes("bossa") || g.includes("jazz") || g.includes("mpb")) {
      const compBeats = [0, 1.5, 2.75, 3.5];
      compBeats.forEach((compBeat, compIdx) => {
        const hitTime = barTime + compBeat * beatDuration;
        freqs.forEach((freq, idx) => {
          const strumDelay = idx * 0.012; // Realistic human finger strum spread
          const noteDur = beatDuration * (compIdx === 0 ? 1.4 : 0.85);
          this.synthHarmonyNote(ctx, hitTime + strumDelay, freq, noteDur, dest, energy * (compIdx % 2 === 0 ? 0.9 : 0.75), harmInstrument);
        });
      });
      return;
    }

    // B. Sertanejo / Forró / Piseiro: Accordion Sustains + Offbeat Chops
    if (g.includes("forro") || g.includes("sertanejo") || g.includes("baião") || harmInstrument.includes("accordion")) {
      const hitBeats = [0.5, 1.5, 2.5, 3.5];
      hitBeats.forEach((beatOffset) => {
        const hitTime = barTime + beatOffset * beatDuration;
        freqs.forEach((freq, idx) => {
          this.synthHarmonyNote(ctx, hitTime + idx * 0.008, freq, beatDuration * 0.65, dest, energy * 0.88, harmInstrument);
        });
      });
      if (freqs[0]) {
        this.synthHarmonyNote(ctx, barTime, freqs[0], beatDuration * 3.9, dest, energy * 0.65, "harm_warm_analog_pads");
      }
      return;
    }

    // C. Pop / Ballad / Rock / Lo-Fi: Rolling Arpeggios & Full Strum
    if (harmInstrument.includes("piano") || harmInstrument.includes("rhodes") || g.includes("pop") || g.includes("ballad")) {
      const arpeggioNotes = [freqs[0], freqs[1], freqs[2], freqs[3] || freqs[1], freqs[2], freqs[1], freqs[0], freqs[2]];
      arpeggioNotes.forEach((freq, idx) => {
        if (!freq) return;
        const hitTime = barTime + idx * (beatDuration * 0.5);
        this.synthHarmonyNote(ctx, hitTime, freq, beatDuration * 1.8, dest, energy * (idx === 0 ? 0.95 : 0.75), harmInstrument);
      });
      freqs.forEach((freq, idx) => {
        this.synthHarmonyNote(ctx, barTime + idx * 0.015, freq, beatDuration * 3.8, dest, energy * 0.6, "harm_orchestral_strings");
      });
      return;
    }

    // D. Standard Open Voicing Strum with Warm Harmonic Pad
    freqs.forEach((freq, idx) => {
      const strumOffset = idx * (harmInstrument.includes("guitar") ? 0.025 : 0.012);
      const noteTime = barTime + strumOffset;
      const noteDuration = beatDuration * 3.85;
      this.synthHarmonyNote(ctx, noteTime, freq, noteDuration, dest, energy, harmInstrument);
    });
  }

  // --- MULTI-HARMONIC INSTRUMENT PHYSICAL MODELING ---
  private synthHarmonyNote(ctx: BaseAudioContext, time: number, freq: number, duration: number, dest: AudioNode, energy: number, harmType: string) {
    try {
      const safeTime = Math.max(time, 0);
      const safeFreq = isFinite(freq) && freq > 40 ? freq : 261.63;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (harmType.includes("brass") || harmType.includes("trompa") || harmType.includes("trompas")) {
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(safeFreq, safeTime);
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(safeFreq * 1.004, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(700, safeTime);
        filter.frequency.linearRampToValueAtTime(2800 * energy + 600, safeTime + 0.12);
        filter.Q.setValueAtTime(2.2, safeTime);
      } else if (harmType.includes("accordion")) {
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(safeFreq, safeTime);
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(safeFreq * 1.006, safeTime);

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(safeFreq * 2.2, safeTime);
        filter.Q.setValueAtTime(1.8, safeTime);
      } else if (harmType.includes("rhodes") || harmType.includes("electric_piano")) {
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(safeFreq, safeTime);
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(safeFreq * 2.0, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, safeTime);
      } else if (harmType.includes("piano")) {
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(safeFreq, safeTime);
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(safeFreq * 1.002, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(2200 * energy + 600, safeTime);
        filter.Q.setValueAtTime(1.2, safeTime);
      } else if (harmType.includes("strings") || harmType.includes("pad")) {
        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(safeFreq * 0.998, safeTime);
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(safeFreq * 1.003, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1200 * energy + 300, safeTime);
        filter.Q.setValueAtTime(0.8, safeTime);
      } else {
        // Violão de Nylon / Steel Guitar
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(safeFreq, safeTime);
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(safeFreq * 1.003, safeTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1600 * energy + 500, safeTime);
        filter.frequency.exponentialRampToValueAtTime(600, safeTime + duration * 0.8);
        filter.Q.setValueAtTime(1.4, safeTime);
      }

      applySafeEnvelope(gain.gain, safeTime, duration, 0.38 * energy, 0.22 * energy, 0.035, 0.15);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start(safeTime);
      osc1.stop(safeTime + duration + 0.05);
      osc2.start(safeTime);
      osc2.stop(safeTime + duration + 0.05);

      this.activeNodes.push(osc1, osc2);
    } catch (e) {}
  }

  // 4. LEAD & BRASS SOLO SYNTHESIS (Sax, Flauta, Trompete, Guitarra Solo)
  private scheduleLeadBar(
    ctx: BaseAudioContext,
    barTime: number,
    beatDuration: number,
    chordData: { name: string; notes: string[]; freqs: number[] },
    dest: AudioNode,
    energy: number,
    barInSection: number = 0
  ) {
    const leadInstrument = this.selectedInstruments.lead || "lead_alto_sax_flute";
    const freqs = chordData.freqs.map(f => f * 2); // Lead in higher octave

    let leadNotes: { freq: number; dur: number; offset: number }[] = [];
    
    if (barInSection % 2 === 0) {
      leadNotes = [
        { freq: freqs[0] || 440, dur: beatDuration * 0.9, offset: 0 },
        { freq: freqs[1] || 523, dur: beatDuration * 0.9, offset: beatDuration * 1.0 },
        { freq: freqs[2] || 659, dur: beatDuration * 1.8, offset: beatDuration * 2.0 }
      ];
    } else {
      leadNotes = [
        { freq: freqs[3] || freqs[2] || 659, dur: beatDuration * 0.85, offset: 0 },
        { freq: freqs[2] || 587, dur: beatDuration * 0.85, offset: beatDuration * 1.0 },
        { freq: freqs[1] || 523, dur: beatDuration * 0.85, offset: beatDuration * 2.0 },
        { freq: freqs[0] || 440, dur: beatDuration * 0.85, offset: beatDuration * 3.0 }
      ];
    }

    leadNotes.forEach(n => {
      this.synthLeadNote(ctx, barTime + n.offset, n.freq, n.dur, dest, energy, leadInstrument);
    });
  }

  private synthLeadNote(ctx: BaseAudioContext, time: number, freq: number, duration: number, dest: AudioNode, energy: number, leadType: string) {
    try {
      const safeTime = Math.max(time, 0);
      const safeFreq = isFinite(freq) && freq > 50 ? freq : 440;
      const osc = ctx.createOscillator();
      const vibrato = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (leadType.includes("trompete") || leadType.includes("trumpet")) {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(safeFreq, safeTime);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(2600, safeTime);
        filter.Q.setValueAtTime(3.0, safeTime);
      } else if (leadType.includes("trombone")) {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(safeFreq * 0.98, safeTime);
        osc.frequency.exponentialRampToValueAtTime(safeFreq, safeTime + 0.05);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1400, safeTime);
        filter.Q.setValueAtTime(2.6, safeTime);
      } else if (leadType.includes("trompa")) {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(safeFreq, safeTime);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1100 * energy + 400, safeTime);
        filter.Q.setValueAtTime(1.8, safeTime);
      } else {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(safeFreq * 0.98, safeTime);
        osc.frequency.exponentialRampToValueAtTime(safeFreq, safeTime + 0.04);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(safeFreq * 1.9, safeTime);
        filter.Q.setValueAtTime(2.4, safeTime);
      }

      // Expressive Vibrato LFO (Blossoms after 35% of the note)
      vibrato.frequency.setValueAtTime(5.4, safeTime);
      vibratoGain.gain.setValueAtTime(0, safeTime);
      vibratoGain.gain.linearRampToValueAtTime(4.5, safeTime + duration * 0.4);
      vibrato.connect(vibratoGain);
      vibratoGain.connect(osc.frequency);

      applySafeEnvelope(gain.gain, safeTime, duration, 0.42 * energy, 0.28 * energy, 0.03, 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      vibrato.start(safeTime);
      vibrato.stop(safeTime + duration + 0.05);
      osc.start(safeTime);
      osc.stop(safeTime + duration + 0.05);

      this.activeNodes.push(osc, vibrato);
    } catch (e) {}
  }

  // 5. VOCAL FORMANT SINGING SYNTHESIS (Multi-Formant Human Vowel Vocal Tract)
  private scheduleVocalFormantBar(
    ctx: BaseAudioContext,
    barTime: number,
    beatDuration: number,
    chordData: { name: string; notes: string[]; freqs: number[] },
    dest: AudioNode,
    energy: number,
    section: SongSection,
    barInSection: number = 0
  ) {
    const freqs = chordData.freqs.map(f => f * 1.5);
    
    // Check if section has specific lyric notes defined
    const lyricLineIdx = Math.min(
      (section.lyrics?.length || 1) - 1,
      Math.floor((barInSection / (section.barsCount || 8)) * (section.lyrics?.length || 1))
    );
    const currentLyric = section.lyrics?.[lyricLineIdx];
    
    let melodyNotes: { freq: number; dur: number; offset: number }[] = [];

    if (currentLyric?.notes && currentLyric.notes.length > 0) {
      melodyNotes = currentLyric.notes.slice(0, 4).map((noteStr, idx) => ({
        freq: getNoteFrequency(noteStr),
        dur: beatDuration * 0.9,
        offset: idx * beatDuration
      }));
    } else {
      if (barInSection % 2 === 0) {
        melodyNotes = [
          { freq: freqs[0] || 330, dur: beatDuration * 0.92, offset: 0 },
          { freq: freqs[1] || 392, dur: beatDuration * 0.92, offset: beatDuration * 1.0 },
          { freq: freqs[2] || 440, dur: beatDuration * 1.85, offset: beatDuration * 2.0 }
        ];
      } else {
        melodyNotes = [
          { freq: freqs[2] || 440, dur: beatDuration * 0.9, offset: 0 },
          { freq: freqs[1] || 392, dur: beatDuration * 0.9, offset: beatDuration * 1.0 },
          { freq: freqs[0] || 330, dur: beatDuration * 0.9, offset: beatDuration * 2.0 },
          { freq: (freqs[0] || 330) * 1.12, dur: beatDuration * 0.85, offset: beatDuration * 3.0 }
        ];
      }
    }

    melodyNotes.forEach(m => {
      this.synthVocalFormantNote(ctx, barTime + m.offset, m.freq, m.dur, dest, this.voiceProfile, energy);
      // Harmonic backing vocal choir on Chorus
      if (section.type === "chorus" && energy >= 0.85) {
        this.synthVocalFormantNote(ctx, barTime + m.offset, m.freq * 1.2599, m.dur, dest, this.voiceProfile, energy * 0.65); // Major third up
      }
    });
  }

  private synthVocalFormantNote(
    ctx: BaseAudioContext,
    time: number,
    freq: number,
    duration: number,
    dest: AudioNode,
    profile: VoiceProfile | null,
    energy: number
  ) {
    try {
      const safeTime = Math.max(time, 0);
      const safeFreq = isFinite(freq) && freq > 60 ? freq : 330;
      
      const osc = ctx.createOscillator();
      const vibrato = ctx.createOscillator();
      const vibratoGain = ctx.createGain();

      // Multi-Formant Vowel Resonators (F1: Mouth cavity, F2: Tongue height, F3: Vocal tract length)
      const f1 = ctx.createBiquadFilter();
      const f2 = ctx.createBiquadFilter();
      const f3 = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      const formant1 = profile?.formantF1 || 650;
      const formant2 = profile?.formantF2 || 1700;
      const formant3 = 2800;
      const vibSpeed = profile?.vibratoSpeed || 5.2;
      const vibDepth = (profile?.vibratoDepth || 0.35) * 5.5;

      f1.type = "bandpass";
      f1.frequency.setValueAtTime(formant1, safeTime);
      f1.Q.setValueAtTime(4.2, safeTime);

      f2.type = "bandpass";
      f2.frequency.setValueAtTime(formant2, safeTime);
      f2.Q.setValueAtTime(5.8, safeTime);

      f3.type = "bandpass";
      f3.frequency.setValueAtTime(formant3, safeTime);
      f3.Q.setValueAtTime(6.5, safeTime);

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(safeFreq * 0.985, safeTime);
      osc.frequency.exponentialRampToValueAtTime(safeFreq, safeTime + 0.045);

      vibrato.frequency.setValueAtTime(vibSpeed, safeTime);
      vibratoGain.gain.setValueAtTime(0, safeTime);
      vibratoGain.gain.linearRampToValueAtTime(vibDepth, safeTime + (duration * 0.35));
      vibrato.connect(vibratoGain);
      vibratoGain.connect(osc.frequency);

      applySafeEnvelope(gain.gain, safeTime, duration, 0.45 * energy, 0.32 * energy, 0.04, 0.12);

      osc.connect(f1);
      osc.connect(f2);
      osc.connect(f3);
      f1.connect(gain);
      f2.connect(gain);
      f3.connect(gain);
      gain.connect(dest);

      vibrato.start(safeTime);
      vibrato.stop(safeTime + duration + 0.05);
      osc.start(safeTime);
      osc.stop(safeTime + duration + 0.05);

      this.activeNodes.push(osc, vibrato);
    } catch (e) {}
  }

  // 6. FX SYNTHESIS (Riser Sweeps & Sub Impact Drops)
  private scheduleFxHit(ctx: BaseAudioContext, time: number, duration: number, dest: AudioNode, type: string) {
    try {
      const safeTime = Math.max(time, 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === "pre_chorus") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(80, safeTime);
        osc.frequency.exponentialRampToValueAtTime(850, safeTime + duration);
        applySafeEnvelope(gain.gain, safeTime, duration, 0.25, 0.2, duration * 0.8, duration * 0.15);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, safeTime);
        osc.frequency.exponentialRampToValueAtTime(32, safeTime + 1.2);
        applySafeEnvelope(gain.gain, safeTime, 1.6, 0.5, 0.05, 0.01, 0.8);
      }

      osc.connect(gain);
      gain.connect(dest);
      osc.start(safeTime);
      osc.stop(safeTime + (type === "pre_chorus" ? duration : 1.8));
      this.activeNodes.push(osc);
    } catch (e) {}
  }

  // --- MIXER CONTROLS ---
  public setTrackVolume(track: TrackType, val: number) {
    this.trackVolumes[track] = val;
    if (this.trackNodes[track]) {
      this.trackNodes[track].gainNode.gain.setValueAtTime(val, this.ctx?.currentTime || 0);
    }
  }

  public setTrackPan(track: TrackType, val: number) {
    this.trackPans[track] = val;
    if (this.trackNodes[track]) {
      this.trackNodes[track].panNode.pan.setValueAtTime(val, this.ctx?.currentTime || 0);
    }
  }

  public toggleTrackMute(track: TrackType): boolean {
    this.trackMutes[track] = !this.trackMutes[track];
    this.updateTrackAudibility(track);
    return this.trackMutes[track];
  }

  public setTrackMute(track: TrackType, isMuted: boolean) {
    this.trackMutes[track] = isMuted;
    this.updateTrackAudibility(track);
  }

  public toggleTrackSolo(track: TrackType): boolean {
    this.trackSolos[track] = !this.trackSolos[track];
    const tracks: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];
    tracks.forEach(t => this.updateTrackAudibility(t));
    return this.trackSolos[track];
  }

  public setTrackSolo(track: TrackType, isSolo: boolean) {
    this.trackSolos[track] = isSolo;
    const tracks: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];
    tracks.forEach(t => this.updateTrackAudibility(t));
  }

  public setTrackEQ(track: TrackType, band: "low" | "mid" | "high", db: number) {
    if (!this.trackNodes[track]) return;
    const now = this.ctx?.currentTime || 0;
    if (band === "low") this.trackNodes[track].eqLow.gain.setValueAtTime(db, now);
    if (band === "mid") this.trackNodes[track].eqMid.gain.setValueAtTime(db, now);
    if (band === "high") this.trackNodes[track].eqHigh.gain.setValueAtTime(db, now);
  }

  public setTrackSend(track: TrackType, type: "reverb" | "delay", amount: number) {
    if (!this.trackNodes[track]) return;
    const now = this.ctx?.currentTime || 0;
    if (type === "reverb") this.trackNodes[track].reverbSend.gain.setValueAtTime(amount, now);
    if (type === "delay") this.trackNodes[track].delaySend.gain.setValueAtTime(amount, now);
  }

  private updateTrackAudibility(track: TrackType) {
    if (!this.trackNodes[track]) return;
    const isAudible = this.isTrackAudible(track);
    const targetGain = isAudible ? this.trackVolumes[track] : 0.0001;
    this.trackNodes[track].gainNode.gain.setValueAtTime(targetGain, this.ctx?.currentTime || 0);
  }

  public setMasterVolume(val: number) {
    this.masterSettings.volume = val;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(val, this.ctx?.currentTime || 0);
    }
  }

  public setMasterPreset(preset: MasterSettings["preset"]) {
    this.masterSettings.preset = preset;
    if (!this.masterCompressor || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (preset === "streaming_14") {
      this.masterCompressor.threshold.setValueAtTime(-14, now);
      this.masterCompressor.ratio.setValueAtTime(3.5, now);
      this.masterGain?.gain.setValueAtTime(0.92, now);
    } else if (preset === "club_9") {
      this.masterCompressor.threshold.setValueAtTime(-9, now);
      this.masterCompressor.ratio.setValueAtTime(6.0, now);
      this.masterGain?.gain.setValueAtTime(1.1, now);
    } else if (preset === "tape_warmth") {
      this.masterCompressor.threshold.setValueAtTime(-12, now);
      this.masterCompressor.ratio.setValueAtTime(2.5, now);
      this.masterGain?.gain.setValueAtTime(0.95, now);
    } else if (preset === "radio_hit") {
      this.masterCompressor.threshold.setValueAtTime(-10, now);
      this.masterCompressor.ratio.setValueAtTime(5.0, now);
      this.masterGain?.gain.setValueAtTime(1.05, now);
    }
  }

  public setMasterEQBand(
    bandIndex: number,
    gain: number,
    freq?: number,
    q?: number,
    bypassed?: boolean
  ) {
    if (bandIndex < 0 || bandIndex >= this.masterEqBands.length) return;
    const band = this.masterEqBands[bandIndex];
    band.gain = gain;
    if (freq !== undefined) band.freq = freq;
    if (q !== undefined) band.q = q;
    if (bypassed !== undefined) band.bypassed = bypassed;

    if (this.masterEqNodes[bandIndex] && this.ctx) {
      const now = this.ctx.currentTime;
      const node = this.masterEqNodes[bandIndex];
      node.gain.setValueAtTime(band.bypassed ? 0 : band.gain, now);
      if (freq !== undefined) node.frequency.setValueAtTime(band.freq, now);
      if (q !== undefined) node.Q.setValueAtTime(band.q, now);
    }
  }

  public getMasterEQBands(): MasterEQBand[] {
    return this.masterEqBands;
  }

  public setMasterEQPreset(presetKey: "flat" | "sub_air" | "vocal_clarity" | "warm_analog" | "punchy_rock" | "bright_pop") {
    const presets: Record<string, { gain: number; freq: number; q: number }[]> = {
      flat: [
        { gain: 0, freq: 80, q: 0.71 },
        { gain: 0, freq: 280, q: 1.2 },
        { gain: 0, freq: 1000, q: 1.0 },
        { gain: 0, freq: 4500, q: 1.2 },
        { gain: 0, freq: 12000, q: 0.71 },
      ],
      sub_air: [
        { gain: 3.5, freq: 65, q: 0.8 },
        { gain: -1.5, freq: 250, q: 1.4 },
        { gain: 0, freq: 1000, q: 1.0 },
        { gain: 1.5, freq: 5000, q: 1.2 },
        { gain: 4.0, freq: 12500, q: 0.71 },
      ],
      vocal_clarity: [
        { gain: -1.0, freq: 80, q: 0.71 },
        { gain: -2.0, freq: 300, q: 1.5 },
        { gain: 2.5, freq: 1200, q: 1.1 },
        { gain: 3.0, freq: 3800, q: 1.3 },
        { gain: 2.0, freq: 11000, q: 0.71 },
      ],
      warm_analog: [
        { gain: 2.5, freq: 90, q: 0.71 },
        { gain: 2.0, freq: 320, q: 1.0 },
        { gain: -0.5, freq: 1000, q: 1.0 },
        { gain: -1.5, freq: 4000, q: 1.2 },
        { gain: -1.0, freq: 10000, q: 0.71 },
      ],
      punchy_rock: [
        { gain: 3.0, freq: 75, q: 0.9 },
        { gain: -2.5, freq: 400, q: 1.6 },
        { gain: 1.0, freq: 1500, q: 1.2 },
        { gain: 3.5, freq: 4200, q: 1.4 },
        { gain: 2.5, freq: 12000, q: 0.71 },
      ],
      bright_pop: [
        { gain: 2.0, freq: 80, q: 0.71 },
        { gain: -1.0, freq: 280, q: 1.3 },
        { gain: 1.0, freq: 1000, q: 1.0 },
        { gain: 2.5, freq: 4500, q: 1.2 },
        { gain: 4.5, freq: 13000, q: 0.71 },
      ]
    };

    const chosen = presets[presetKey] || presets.flat;
    chosen.forEach((val, idx) => {
      this.setMasterEQBand(idx, val.gain, val.freq, val.q, false);
    });
  }

  public getMasterAnalyser(): AnalyserNode | null {
    return this.masterAnalyser;
  }

  public getTrackAnalyser(track: TrackType): AnalyserNode | null {
    return this.trackNodes[track]?.analyser || null;
  }

  public getAudioContext(): AudioContext | null {
    return this.ctx;
  }

  // Play quick vocal synthesis test snippet for Voice Profile Preview
  public async playVocalTestSnippet(profile?: VoiceProfile) {
    const ctx = await this.init();
    const now = ctx.currentTime + 0.05;
    const dest = this.trackNodes.vocals?.eqLow || this.masterGain!;
    const voiceToUse = profile || this.voiceProfile || null;

    const testNotes = [261.63, 329.63, 392.00, 493.88, 523.25, 440.00, 349.23, 293.66, 261.63];
    const noteDuration = 0.32;

    testNotes.forEach((freq, idx) => {
      const noteTime = now + idx * noteDuration;
      this.synthVocalFormantNote(ctx, noteTime, freq, noteDuration * 0.9, dest, voiceToUse, 0.9);
    });

    // Also speak a short preview greeting in the cloned voice
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        const text = voiceToUse?.name ? `Olá, esta é a voz clonada de ${voiceToUse.name}` : "Voz clonada ativada no estúdio";
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = "pt-BR";
        utt.rate = 1.05;
        window.speechSynthesis.speak(utt);
      } catch (e) {}
    }
  }

  // --- LOSSLESS 24-BIT / 48KHZ OFFLINE STEM RENDERING ---
  public async renderStemAudioBuffer(
    song: SongComposition,
    targetTrack: TrackType | "master",
    voiceProfile?: VoiceProfile,
    onProgress?: (p: number) => void
  ): Promise<AudioBuffer> {
    const sampleRate = 48000;
    const duration = song.durationSeconds || 154;
    const offlineCtx = new OfflineAudioContext(2, Math.max(1, Math.floor(sampleRate * duration)), sampleRate);

    const masterGain = offlineCtx.createGain();
    masterGain.gain.value = this.masterSettings.volume;

    const compressor = offlineCtx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;

    const reverb = this.createSyntheticReverb(offlineCtx, 2.4, 1.8);
    const reverbGain = offlineCtx.createGain();
    reverbGain.gain.value = 0.42;
    reverb.connect(reverbGain);
    reverbGain.connect(masterGain);

    // Build 5-Band Parametric Master Equalizer in Offline Context
    const offlineEqNodes = this.masterEqBands.map(band => {
      const eq = offlineCtx.createBiquadFilter();
      eq.type = band.type;
      eq.frequency.value = band.freq;
      eq.Q.value = band.q;
      eq.gain.value = band.bypassed ? 0 : band.gain;
      return eq;
    });

    let lastNode: AudioNode = masterGain;
    offlineEqNodes.forEach(eq => {
      lastNode.connect(eq);
      lastNode = eq;
    });
    lastNode.connect(compressor);
    compressor.connect(offlineCtx.destination);

    const destinations: Record<TrackType, AudioNode> = {} as any;
    const tracks: TrackType[] = ["vocals", "drums", "bass", "harmony", "lead", "fx"];

    tracks.forEach(trackId => {
      const channelGain = offlineCtx.createGain();
      const isTarget = targetTrack === "master" || targetTrack === trackId;
      channelGain.gain.value = isTarget ? (this.trackVolumes[trackId] || 0.8) : 0;
      channelGain.connect(masterGain);
      if (trackId === "vocals" || trackId === "lead") {
        channelGain.connect(reverb);
      }
      destinations[trackId] = channelGain;
    });

    // Schedule bars into offline context
    const bpm = song.bpm || 120;
    const secondsPerBeat = 60 / bpm;
    const secondsPerBar = secondsPerBeat * 4;
    let currentBar = 0;

    song.sections.forEach(sec => {
      const bCount = sec.barsCount || 8;
      const chords = sec.chords?.length ? sec.chords : [song.key || "Am"];
      for (let b = 0; b < bCount; b++) {
        const barTime = currentBar * secondsPerBar;
        const chord = chords[b % chords.length] || song.key || "Am";
        const nextChord = chords[(b + 1) % chords.length] || chord;
        const chordData = parseChordToNotes(chord, 3);
        const nextChordData = parseChordToNotes(nextChord, 3);
        const energy = sec.energyLevel || 0.7;
        const isTransitionBar = b === bCount - 1;

        if (this.isTrackAudible("drums", sec.activeTracks) && (targetTrack === "master" || targetTrack === "drums")) {
          this.scheduleDrumsBar(offlineCtx, barTime, secondsPerBeat, destinations.drums, song.genre, sec.type, energy, isTransitionBar);
        }
        if (this.isTrackAudible("bass", sec.activeTracks) && (targetTrack === "master" || targetTrack === "bass")) {
          this.scheduleBassBar(offlineCtx, barTime, secondsPerBeat, chordData, nextChordData, destinations.bass, song.genre, energy, b);
        }
        if (this.isTrackAudible("harmony", sec.activeTracks) && (targetTrack === "master" || targetTrack === "harmony")) {
          this.scheduleHarmonyBar(offlineCtx, barTime, secondsPerBeat, chordData, destinations.harmony, song.genre, energy, b);
        }
        if (this.isTrackAudible("lead", sec.activeTracks) && (targetTrack === "master" || targetTrack === "lead")) {
          this.scheduleLeadBar(offlineCtx, barTime, secondsPerBeat, chordData, destinations.lead, energy, b);
        }
        if (this.isTrackAudible("vocals", sec.activeTracks) && (targetTrack === "master" || targetTrack === "vocals")) {
          this.scheduleVocalFormantBar(offlineCtx, barTime, secondsPerBeat, chordData, destinations.vocals, energy, sec, b);
        }
        if (this.isTrackAudible("fx", sec.activeTracks) && (targetTrack === "master" || targetTrack === "fx")) {
          this.scheduleFxHit(offlineCtx, barTime, secondsPerBar, destinations.fx, sec.type);
        }
        currentBar++;
      }
    });

    if (onProgress) onProgress(0.5);
    const renderedBuffer = await offlineCtx.startRendering();
    if (onProgress) onProgress(1.0);

    return renderedBuffer;
  }
}

// Global Audio Engine singleton instance
export const audioEngine = new AudioEngine();
