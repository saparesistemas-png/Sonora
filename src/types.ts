export interface LyricLine {
  text: string;
  chord: string;
  vocalFormant?: string;
  notes?: string[];
  durationBars?: number;
  startTimeSeconds?: number;
  durationSeconds?: number;
}

export interface CopyrightComplianceInfo {
  certificateId: string;
  isrc: string;
  upc: string;
  publisher: string;
  copyrightOwner: string;
  plagiarismRisk: string; // e.g. "0.0% (Livre de Plágio)"
  originalityScore: number; // e.g. 99.8
  melodicFingerprint: string;
  harmonicUniqueness: string;
  lyricOriginality: string;
  ecadStatus: string;
  contentIdStatus: string;
  verificationTimestamp: string;
  auditorNotes: string;
}

export interface VoiceSyncSettings {
  autoSyncEnabled: boolean;
  syllableRate: number; // 0.8 to 1.5
  formantResonanceBoost: number; // 0 to 1
  autotunePrecision: "soft" | "natural" | "hard_trap";
  pitchSnap: boolean;
}

export interface SongSection {
  id: string;
  name: string;
  type: "intro" | "verse" | "pre_chorus" | "chorus" | "bridge" | "solo" | "outro";
  startBar: number;
  barsCount: number;
  chords: string[];
  lyrics: LyricLine[];
  energyLevel: number;
  activeTracks?: string[];
}

export interface ArrangementNotes {
  drumStyle: string;
  bassStyle: string;
  harmonyStyle: string;
  leadStyle: string;
  vocalStyle: string;
}

export interface ID3Metadata {
  title: string;
  artist: string;
  album: string;
  year: number | string;
  genre: string;
  trackNumber?: string;
  composer?: string;
  publisher?: string;
  copyright?: string;
  isrc?: string;
  upc?: string;
  comments?: string;
  coverArtUrl?: string;
  encodedBy?: string;
}

export interface DistributionInfo {
  isrc: string;
  upc: string;
  copyright: string;
  coverArtPrompt: string;
  coverArtColors: string[];
  spotifyPitch: string;
  tiktokHookTimestamp: string;
  socialCaption: string;
}

export interface SongComposition {
  id: string;
  title: string;
  artist: string;
  genre: string;
  subgenre: string;
  mood: string;
  key: string;
  scale: string;
  bpm: number;
  timeSignature: string;
  durationSeconds: number;
  conceptDescription: string;
  arrangementNotes: ArrangementNotes;
  sections: SongSection[];
  distribution: DistributionInfo;
  compliance?: CopyrightComplianceInfo;
  voiceSync?: VoiceSyncSettings;
  id3Metadata?: ID3Metadata;
  createdAt: string;
  coverArtUrl?: string;
}

export interface VoiceProfile {
  id: string;
  name: string;
  timbre: string;
  pitchRange: string;
  formantF1: number;
  formantF2: number;
  formantF3: number;
  vibratoSpeed: number;
  vibratoDepth: number;
  breathiness: number;
  autotuneSpeed: string;
  brightness: number;
  warmth: number;
  recommendation: string;
  sampleAudioUrl?: string;
  isCustomUserVoice?: boolean;
}

export type TrackType = "vocals" | "drums" | "bass" | "harmony" | "lead" | "fx";

export interface TrackInstrumentOption {
  id: string;
  name: string;
  category: string;
  description: string;
  iconName?: string;
  timbreType: string;
}

export interface SongInstrumentsSelection {
  drums: string;
  bass: string;
  harmony: string;
  lead: string;
  fx: string;
}

export interface RhythmPreset {
  id: string;
  name: string;
  category: "brasileiro" | "latino" | "urbano" | "pop_rock" | "sacro" | "eletronico";
  categoryLabel: string;
  defaultBpm: number;
  timeSignature: string;
  defaultKey: string;
  promptTemplate: string;
  defaultInstruments: SongInstrumentsSelection;
  description: string;
  tags: string[];
}

export interface TrackChannel {
  id: TrackType;
  name: string;
  shortName: string;
  color: string;
  volume: number; // 0 to 1.2 (default 0.8)
  pan: number; // -1 to 1 (default 0)
  isMuted: boolean;
  isSolo: boolean;
  eqLow: number; // -12dB to +12dB
  eqMid: number; // -12dB to +12dB
  eqHigh: number; // -12dB to +12dB
  reverbSend: number; // 0 to 1
  delaySend: number; // 0 to 1
  vuLevel: number; // 0 to 1
}

export interface MasterEQBand {
  id: number;
  name: string;
  type: "lowshelf" | "peaking" | "highshelf";
  freq: number; // in Hz (e.g. 60, 250, 1000, 4500, 12000)
  gain: number; // in dB (-12 to +12)
  q: number; // Q-factor (0.3 to 6.0)
  bypassed?: boolean;
}

export interface MasterSettings {
  volume: number;
  limiterCeiling: number; // -0.1 dB
  targetLufs: number; // -14 for streaming, -9 for club
  stereoWidth: number; // 0 to 2
  preset: "streaming_14" | "club_9" | "tape_warmth" | "acoustic_air" | "radio_hit";
  eqBands?: MasterEQBand[];
}

export interface DistributionPlatform {
  id: string;
  name: string;
  category: "streaming" | "social";
  iconName: string;
  status: "idle" | "connecting" | "uploading" | "live" | "scheduled";
  releaseUrl?: string;
  listenersCount?: number;
  streamEstimated?: number;
}

export interface StemBufferDiagnostic {
  trackId: TrackType | "master";
  trackName: string;
  sampleRate: number;
  durationSeconds: number;
  totalSamples: number;
  channels: number;
  peakDb: number;
  peakLinear: number;
  rmsPercentage: number;
  nonSilentPercentage: number;
  memorySizeKb: number;
  status: "VERIFIED_OK" | "WARNING_LOW_ENERGY" | "SILENT_STEM" | "NOT_LOADED" | "ERROR";
  diagnosticMessage: string;
}

export interface StemBufferDiagnosticReport {
  songId: string;
  songTitle: string;
  sampleRate: number;
  totalDurationSeconds: number;
  stems: Record<TrackType | "master", StemBufferDiagnostic>;
  isReadyForPlayback: boolean;
  audioWorkletActive: boolean;
  verificationTimestamp: string;
  activeStemsCount: number;
  summary: string;
}

