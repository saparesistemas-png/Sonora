import React, { useState } from "react";
import { 
  X, 
  Download, 
  Archive, 
  Music, 
  FileCheck, 
  CheckCircle2, 
  RefreshCw, 
  ShieldCheck, 
  Radio, 
  FileText,
  Tag,
  Edit3,
  Image as ImageIcon
} from "lucide-react";
import { SongComposition, TrackType, VoiceProfile } from "../types";
import { audioEngine } from "../services/audioEngine";
import { 
  audioBufferToWav24Bit, 
  exportStemsZipPackage, 
  generateMidiFile,
  generateLrcLyrics,
  generateChordChartTxt, 
  triggerBlobDownload 
} from "../services/audioExporter";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: SongComposition;
  voiceProfile: VoiceProfile;
  onOpenProjectSettings?: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  song,
  voiceProfile,
  onOpenProjectSettings,
}) => {
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState({ text: "", percentage: 0 });
  const [exportingTrack, setExportingTrack] = useState<string | null>(null);

  if (!isOpen) return null;

  const id3 = song.id3Metadata;
  const displayTitle = id3?.title || song.title;
  const displayArtist = id3?.artist || song.artist;
  const displayAlbum = id3?.album || `${song.title} - Single`;
  const displayYear = id3?.year || new Date().getFullYear();
  const displayIsrc = id3?.isrc || song.distribution?.isrc || "BR-HNZ-26-00001";
  const displayCover = id3?.coverArtUrl || song.coverArtUrl;

  // Single Master Export
  const handleExportMaster = async () => {
    setExportingTrack("master");
    try {
      const audioBuffer = await audioEngine.renderStemAudioBuffer(song, "master", voiceProfile);
      const wavBlob = audioBufferToWav24Bit(audioBuffer);
      triggerBlobDownload(wavBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_MASTER_48kHz_24bit.wav`);
    } catch (e) {
      console.error(e);
      alert("Erro ao renderizar master WAV.");
    } finally {
      setExportingTrack(null);
    }
  };

  // Single Stem Export
  const handleExportStem = async (trackId: TrackType, label: string) => {
    setExportingTrack(trackId);
    try {
      const audioBuffer = await audioEngine.renderStemAudioBuffer(song, trackId, voiceProfile);
      const wavBlob = audioBufferToWav24Bit(audioBuffer);
      triggerBlobDownload(wavBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_STEM_${label}_48kHz_24bit.wav`);
    } catch (e) {
      console.error(e);
      alert(`Erro ao renderizar stem ${label}.`);
    } finally {
      setExportingTrack(null);
    }
  };

  // Multitrack MIDI Export
  const handleExportMidi = () => {
    try {
      const midiBlob = generateMidiFile(song);
      triggerBlobDownload(midiBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_Multitrack.mid`);
    } catch (e) {
      console.error(e);
      alert("Erro ao gerar arquivo MIDI.");
    }
  };

  // Synced LRC Export
  const handleExportLrc = () => {
    try {
      const lrcContent = generateLrcLyrics(song);
      const lrcBlob = new Blob([lrcContent], { type: "text/plain;charset=utf-8" });
      triggerBlobDownload(lrcBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_Lyrics.lrc`);
    } catch (e) {
      console.error(e);
    }
  };

  // Lead Sheet TXT Export
  const handleExportLeadSheet = () => {
    try {
      const txtContent = generateChordChartTxt(song);
      const txtBlob = new Blob([txtContent], { type: "text/plain;charset=utf-8" });
      triggerBlobDownload(txtBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_LeadSheet_Chords.txt`);
    } catch (e) {
      console.error(e);
    }
  };

  // Full Stems ZIP Bundle
  const handleExportFullZip = async () => {
    setIsExportingZip(true);
    setZipProgress({ text: "Iniciando renderização de stems...", percentage: 5 });

    try {
      const zipBlob = await exportStemsZipPackage(song, voiceProfile, (text, percentage) => {
        setZipProgress({ text, percentage });
      });

      triggerBlobDownload(zipBlob, `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_Stems_Package_48k_24bit.zip`);
    } catch (e) {
      console.error(e);
      alert("Erro ao exportar pacote ZIP.");
    } finally {
      setIsExportingZip(false);
      setZipProgress({ text: "", percentage: 0 });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 max-w-2xl w-full shadow-2xl flex flex-col gap-6 relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          id="btn_close_export_modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 via-indigo-600 to-rose-500 p-0.5 shadow-lg flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Download className="w-6 h-6 text-sky-400" />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Exportação de Estúdio em Alta Fidelidade
            </h2>
            <p className="text-xs text-slate-400">
              Faixas isoladas (Stems) e Master Stereo em 48.000 Hz / 24-bit PCM para importação em DAWs externas.
            </p>
          </div>
        </div>

        {/* ID3 Metadata & Artwork Summary Card */}
        <div className="bg-[#081524] border border-indigo-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border border-indigo-500/50 shrink-0 bg-slate-950 shadow-md">
              {displayCover ? (
                <img src={displayCover} alt={displayTitle} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-600">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white truncate block">{displayTitle}</span>
                <span className="px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 font-mono text-[9px] border border-indigo-800/50">
                  ID3v2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {displayArtist} • <span className="text-slate-400">{displayAlbum} ({displayYear})</span>
              </p>
              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-emerald-400">
                <span>ISRC: {displayIsrc}</span>
                <span>• {song.genre}</span>
              </div>
            </div>
          </div>

          {onOpenProjectSettings && (
            <button
              id="btn_export_modal_edit_id3"
              type="button"
              onClick={() => {
                onClose();
                onOpenProjectSettings();
              }}
              className="px-3 py-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 border border-indigo-500/50 text-indigo-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm"
              title="Personalizar artista, álbum, ano, capa e códigos ISRC"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Personalizar ID3 & Capa</span>
              <span className="sm:hidden">Editar</span>
            </button>
          )}
        </div>

        {/* Main High Resolution ZIP Bundle Card */}
        <div className="bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-950 border border-indigo-500/50 rounded-2xl p-5 flex flex-col gap-3 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Archive className="w-5 h-5 text-sky-400" />
              <span className="text-sm font-bold text-white">
                Pacote Completo de Stems Multi-Pistas (ZIP)
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-sky-950 text-sky-300 font-mono text-[10px] border border-sky-700/60">
              48kHz / 24-BIT LOSSLESS
            </span>
          </div>

          <p className="text-xs text-slate-300">
            Contém todos os 6 Stems individuais + Master estéreo + arquivo de letra sincronizada (.LRC) + Cifra completa (.TXT) + Metadados ISRC (.JSON).
          </p>

          {/* Progress Bar when generating ZIP */}
          {isExportingZip && (
            <div className="flex flex-col gap-1.5 bg-slate-900/90 p-3 rounded-xl border border-sky-500/40">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-sky-300 font-semibold">{zipProgress.text}</span>
                <span className="text-white">{zipProgress.percentage}%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${zipProgress.percentage}%` }}
                  className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-rose-500 transition-all duration-150"
                />
              </div>
            </div>
          )}

          <button
            id="btn_export_all_stems_zip"
            type="button"
            disabled={isExportingZip}
            onClick={handleExportFullZip}
            className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all ${
              isExportingZip
                ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                : "bg-gradient-to-r from-sky-500 via-indigo-600 to-rose-500 hover:from-sky-400 hover:to-rose-400 text-white shadow-sky-500/25 cursor-pointer active:scale-98"
            }`}
          >
            {isExportingZip ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-sky-300" />
                <span>Processando Áudio em Alta Definição...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Baixar Pacote ZIP de Stems (1-Clique)</span>
              </>
            )}
          </button>
        </div>

        {/* Individual Stems Download Grid */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Ou Baixar Faixas Isoladas Individualmente:
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Master Track */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-white block">Master Stereo Final</span>
                <span className="text-[10px] text-slate-400 font-mono">WAV 48kHz • -14 LUFS</span>
              </div>
              <button
                id="btn_export_single_master"
                onClick={handleExportMaster}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "master" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>

            {/* Vocals Stem */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-rose-300 block">Vocal Lead (Clone)</span>
                <span className="text-[10px] text-slate-400 font-mono">Voz isolada sem reverb</span>
              </div>
              <button
                id="btn_export_single_vocals"
                onClick={() => handleExportStem("vocals", "Vocais_Lead")}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "vocals" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>

            {/* Drums Stem */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-amber-300 block">Bateria & Percussão</span>
                <span className="text-[10px] text-slate-400 font-mono">Kick, Snare, Hi-Hats, Toms</span>
              </div>
              <button
                id="btn_export_single_drums"
                onClick={() => handleExportStem("drums", "Bateria_Percussao")}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "drums" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>

            {/* Bass Stem */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-emerald-300 block">Baixo & Sub</span>
                <span className="text-[10px] text-slate-400 font-mono">Bassline & Sub frequências</span>
              </div>
              <button
                id="btn_export_single_bass"
                onClick={() => handleExportStem("bass", "Baixo_Sub")}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "bass" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>

            {/* Harmony Stem */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-sky-300 block">Harmonia & Acordes</span>
                <span className="text-[10px] text-slate-400 font-mono">Pianos, Guitarras, Pads</span>
              </div>
              <button
                id="btn_export_single_harmony"
                onClick={() => handleExportStem("harmony", "Harmonia_Pianos")}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "harmony" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>

            {/* Lead & Solos Stem */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <span className="text-xs font-semibold text-purple-300 block">Lead & Solos</span>
                <span className="text-[10px] text-slate-400 font-mono">Linhas melódicas e solos</span>
              </div>
              <button
                id="btn_export_single_lead"
                onClick={() => handleExportStem("lead", "Lead_Solos")}
                disabled={exportingTrack !== null}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs font-medium flex items-center gap-1.5 transition-all"
              >
                {exportingTrack === "lead" ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>WAV</span>
              </button>
            </div>
          </div>
        </div>

        {/* MIDI, Lyrics & Chord Sheets Row */}
        <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Arquivos de Partitura, MIDI & Letra:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              id="btn_export_midi_file"
              type="button"
              onClick={handleExportMidi}
              className="p-2.5 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-700/60 text-indigo-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <Music className="w-4 h-4 text-indigo-400" />
              <span>Baixar MIDI (.MID)</span>
            </button>

            <button
              id="btn_export_lrc_file"
              type="button"
              onClick={handleExportLrc}
              className="p-2.5 rounded-xl bg-sky-950/60 hover:bg-sky-900/60 border border-sky-700/60 text-sky-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <FileCheck className="w-4 h-4 text-sky-400" />
              <span>Letra .LRC Sincronizada</span>
            </button>

            <button
              id="btn_export_chords_file"
              type="button"
              onClick={handleExportLeadSheet}
              className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <FileText className="w-4 h-4 text-slate-400" />
              <span>Cifra & Lead Sheet (.TXT)</span>
            </button>
          </div>
        </div>

        {/* DAW Compatibility Notice */}
        <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Compatibilidade total com <strong className="text-white">Pro Tools, Logic Pro, Ableton Live, FL Studio, Reaper e Cubase</strong>.
          </span>
        </div>

      </div>
    </div>
  );
};
