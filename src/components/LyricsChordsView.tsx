import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, 
  Copy, 
  Check, 
  Music, 
  Sparkles, 
  BookOpen, 
  Mic2, 
  Plus, 
  Minus, 
  ChevronUp, 
  ChevronDown,
  Info,
  X,
  Volume2
} from "lucide-react";
import { SongComposition, SongSection } from "../types";
import { generateChordChartTxt, generateLrcLyrics } from "../services/audioExporter";

interface LyricsChordsViewProps {
  song: SongComposition;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}

const CHROMATIC_SCALE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function transposeChord(chord: string, semitones: number): string {
  if (!chord || semitones === 0) return chord;
  const match = chord.trim().match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;

  let root = match[1].toUpperCase();
  if (root === "DB") root = "C#";
  if (root === "EB") root = "D#";
  if (root === "GB") root = "F#";
  if (root === "AB") root = "G#";
  if (root === "BB") root = "A#";

  const extension = match[2] || "";
  const rootIdx = CHROMATIC_SCALE.indexOf(root);
  if (rootIdx === -1) return chord;

  let newIdx = (rootIdx + semitones) % 12;
  if (newIdx < 0) newIdx += 12;

  return `${CHROMATIC_SCALE[newIdx]}${extension}`;
}

// Database of common chord guitar tabs and piano notes
const CHORD_DIAGRAMS: Record<string, { frets: string[]; piano: string[]; name: string }> = {
  "Am": { frets: ["X", "0", "2", "2", "1", "0"], piano: ["A", "C", "E"], name: "Lá Menor" },
  "Am7": { frets: ["X", "0", "2", "0", "1", "0"], piano: ["A", "C", "E", "G"], name: "Lá Menor com Sétima" },
  "C": { frets: ["X", "3", "2", "0", "1", "0"], piano: ["C", "E", "G"], name: "Dó Maior" },
  "Cmaj7": { frets: ["X", "3", "2", "0", "0", "0"], piano: ["C", "E", "G", "B"], name: "Dó Maior com Sétima Maior" },
  "Dm": { frets: ["X", "X", "0", "2", "3", "1"], piano: ["D", "F", "A"], name: "Ré Menor" },
  "Dm7": { frets: ["X", "X", "0", "2", "1", "1"], piano: ["D", "F", "A", "C"], name: "Ré Menor com Sétima" },
  "Em": { frets: ["0", "2", "2", "0", "0", "0"], piano: ["E", "G", "B"], name: "Mi Menor" },
  "Em7": { frets: ["0", "2", "0", "0", "0", "0"], piano: ["E", "G", "B", "D"], name: "Mi Menor com Sétima" },
  "F": { frets: ["1", "3", "3", "2", "1", "1"], piano: ["F", "A", "C"], name: "Fá Maior (Pestana)" },
  "F#m": { frets: ["2", "4", "4", "2", "2", "2"], piano: ["F#", "A", "C#"], name: "Fá Sustenido Menor" },
  "G": { frets: ["3", "2", "0", "0", "0", "3"], piano: ["G", "B", "D"], name: "Sol Maior" },
  "G7": { frets: ["3", "2", "0", "0", "0", "1"], piano: ["G", "B", "D", "F"], name: "Sol com Sétima Dominante" },
  "A": { frets: ["X", "0", "2", "2", "2", "0"], piano: ["A", "C#", "E"], name: "Lá Maior" },
  "A7": { frets: ["X", "0", "2", "0", "2", "0"], piano: ["A", "C#", "E", "G"], name: "Lá com Sétima" },
  "B7": { frets: ["X", "2", "1", "2", "0", "2"], piano: ["B", "D#", "F#", "A"], name: "Si com Sétima" },
  "Bm": { frets: ["X", "2", "4", "4", "3", "2"], piano: ["B", "D", "F#"], name: "Si Menor" },
  "D": { frets: ["X", "X", "0", "2", "3", "2"], piano: ["D", "F#", "A"], name: "Ré Maior" },
  "E": { frets: ["0", "2", "2", "1", "0", "0"], piano: ["E", "G#", "B"], name: "Mi Maior" },
};

export const LyricsChordsView: React.FC<LyricsChordsViewProps> = ({
  song,
  currentTime,
  duration,
  onSeek,
}) => {
  const [copiedTxt, setCopiedTxt] = useState(false);
  const [copiedLrc, setCopiedLrc] = useState(false);
  const [viewMode, setViewMode] = useState<"karaoke" | "chordsheet">("karaoke");
  const [transposeSemitones, setTransposeSemitones] = useState(0);
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("base");
  const [selectedChordDiagram, setSelectedChordDiagram] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const handleCopyTxt = () => {
    let text = generateChordChartTxt(song);
    if (transposeSemitones !== 0) {
      text = `[TOM TRANSPOSITADO: ${transposeSemitones > 0 ? `+${transposeSemitones}` : transposeSemitones} SEMITONS]\n` + text;
    }
    navigator.clipboard.writeText(text);
    setCopiedTxt(true);
    setTimeout(() => setCopiedTxt(false), 2000);
  };

  const handleCopyLrc = () => {
    const lrc = generateLrcLyrics(song);
    navigator.clipboard.writeText(lrc);
    setCopiedLrc(true);
    setTimeout(() => setCopiedLrc(false), 2000);
  };

  // Find active section index based on current time
  const bpm = song.bpm || 120;
  const secondsPerBeat = 60 / bpm;
  const secondsPerBar = secondsPerBeat * 4;

  let currentBarCounter = 0;
  let activeSectionId = "";

  for (const sec of song.sections) {
    const secStartTime = currentBarCounter * secondsPerBar;
    const secDur = (sec.barsCount || 8) * secondsPerBar;
    if (currentTime >= secStartTime && currentTime < secStartTime + secDur) {
      activeSectionId = sec.id;
      break;
    }
    currentBarCounter += (sec.barsCount || 8);
  }

  // Smooth auto-scroll to active section
  useEffect(() => {
    if (activeSectionId && viewMode === "karaoke" && scrollContainerRef.current) {
      const activeEl = document.getElementById(`lyrics_section_${activeSectionId}`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [activeSectionId, viewMode]);

  const activeChordInfo = selectedChordDiagram ? CHORD_DIAGRAMS[selectedChordDiagram] || {
    frets: ["-", "-", "-", "-", "-", "-"],
    piano: [selectedChordDiagram],
    name: selectedChordDiagram
  } : null;

  return (
    <div id="lyrics_chords_view_container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-5 relative">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            Letra Oficial, Métrica & Mapa de Cifras
          </h2>
          <p className="text-xs text-slate-400">
            Letra sincronizada com teleprompter, transpositor de tom e dicionário de acordes.
          </p>
        </div>

        {/* Action Controls: Transposer, Font Size & Copy Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Key Transposition */}
          <div className="flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] font-mono mr-1">Tom:</span>
            <button
              id="btn_transpose_down"
              onClick={() => setTransposeSemitones(prev => Math.max(-11, prev - 1))}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer"
              title="Abaixar 1 semitom"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className={`font-mono font-bold px-1.5 min-w-[28px] text-center ${transposeSemitones !== 0 ? "text-amber-400" : "text-white"}`}>
              {transposeSemitones > 0 ? `+${transposeSemitones}` : transposeSemitones}
            </span>
            <button
              id="btn_transpose_up"
              onClick={() => setTransposeSemitones(prev => Math.min(11, prev + 1))}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 transition-all cursor-pointer"
              title="Aumentar 1 semitom"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {transposeSemitones !== 0 && (
              <button
                onClick={() => setTransposeSemitones(0)}
                className="ml-1 text-[10px] text-slate-500 hover:text-white underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Font Size Scaling */}
          <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setFontSize("sm")}
              className={`px-2 py-1 rounded-lg ${fontSize === "sm" ? "bg-slate-800 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              A-
            </button>
            <button
              onClick={() => setFontSize("base")}
              className={`px-2 py-1 rounded-lg ${fontSize === "base" ? "bg-slate-800 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              A
            </button>
            <button
              onClick={() => setFontSize("lg")}
              className={`px-2 py-1 rounded-lg ${fontSize === "lg" ? "bg-slate-800 text-white font-bold" : "text-slate-400 hover:text-white"}`}
            >
              A+
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex text-xs font-medium">
            <button
              onClick={() => setViewMode("karaoke")}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === "karaoke"
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Teleprompter
            </button>
            <button
              onClick={() => setViewMode("chordsheet")}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === "chordsheet"
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Cifra TXT
            </button>
          </div>

          <button
            onClick={handleCopyTxt}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
            title="Copiar Cifra"
          >
            {copiedTxt ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span className="hidden sm:inline">Copiar Cifra</span>
          </button>

          <button
            onClick={handleCopyLrc}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
            title="Copiar formato .LRC"
          >
            {copiedLrc ? <Check className="w-4 h-4 text-emerald-400" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
            <span className="hidden sm:inline">.LRC</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === "karaoke" ? (
        <div ref={scrollContainerRef} className="flex flex-col gap-4 max-h-[560px] overflow-y-auto pr-2 scroll-smooth">
          {song.sections.map((section: SongSection) => {
            const isActive = section.id === activeSectionId;
            const transposedSectionChords = section.chords.map(c => transposeChord(c, transposeSemitones));

            return (
              <div
                key={section.id}
                id={`lyrics_section_${section.id}`}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isActive
                    ? "bg-slate-950 border-sky-500/80 shadow-lg shadow-sky-500/10 ring-1 ring-sky-500/40"
                    : "bg-slate-950/60 border-slate-800/80 hover:border-slate-700"
                }`}
              >
                {/* Section Header */}
                <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-sky-950/80 border border-sky-800/60 text-sky-300 text-xs font-bold uppercase tracking-wider">
                      {section.name}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                      <span>Acordes:</span>
                      {transposedSectionChords.map((ch, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedChordDiagram(ch)}
                          className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 font-bold transition-all hover:scale-105 cursor-pointer"
                          title="Ver digitação / posições deste acorde"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isActive && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-400 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      Tocando Agora
                    </span>
                  )}
                </div>

                {/* Lyric Lines with Chords */}
                <div className="flex flex-col gap-3.5">
                  {section.lyrics?.map((line, lIdx) => {
                    const rawChord = line.chord || song.key;
                    const chord = transposeChord(rawChord, transposeSemitones);

                    const lineStart = line.startTimeSeconds ?? (currentBarCounter * secondsPerBar + (lIdx * (section.barsCount || 8) * secondsPerBar) / (section.lyrics?.length || 1));
                    const lineDur = line.durationSeconds ?? ((section.barsCount || 8) * secondsPerBar) / (section.lyrics?.length || 1);
                    const isLineActive = isActive && currentTime >= lineStart && currentTime < lineStart + lineDur;
                    const lineProgress = isLineActive ? Math.min(1, Math.max(0, (currentTime - lineStart) / lineDur)) : 0;

                    const formatSec = (s: number) => {
                      const m = Math.floor(s / 60);
                      const sec = Math.floor(s % 60);
                      return `${m}:${sec.toString().padStart(2, "0")}`;
                    };

                    return (
                      <div 
                        key={lIdx} 
                        onClick={() => onSeek(lineStart)}
                        className={`flex flex-col gap-1 p-2.5 rounded-xl transition-all cursor-pointer group relative overflow-hidden ${
                          isLineActive 
                            ? "bg-sky-950/40 border border-sky-500/50 shadow-inner" 
                            : "hover:bg-slate-900/60 border border-transparent"
                        }`}
                        title="Clique para sincronizar e tocar a partir deste verso"
                      >
                        {/* Progressive line sync glow bar */}
                        {isLineActive && (
                          <div 
                            className="absolute left-0 bottom-0 top-0 bg-sky-500/10 transition-all pointer-events-none"
                            style={{ width: `${lineProgress * 100}%` }}
                          />
                        )}

                        <div className="flex items-center justify-between gap-2 relative z-10">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedChordDiagram(chord);
                              }}
                              className="text-xs font-bold text-amber-400 font-mono bg-slate-900/90 hover:bg-slate-800 px-2 py-0.5 rounded border border-amber-500/30 transition-all hover:scale-105 cursor-pointer"
                              title="Clique para ver digitação no violão e piano"
                            >
                              {chord}
                            </button>
                            {line.notes && line.notes.length > 0 && (
                              <span className="text-[10px] font-mono text-indigo-300">
                                Melodia: {line.notes.join(" - ")}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-slate-500 group-hover:text-sky-400 transition-colors">
                              ⏱ {formatSec(lineStart)}
                            </span>
                            {isLineActive && (
                              <span className="text-[10px] font-bold text-sky-400 font-mono bg-sky-900/80 px-1.5 py-0.5 rounded">
                                Sincronizado ({Math.round(lineProgress * 100)}%)
                              </span>
                            )}
                          </div>
                        </div>

                        <p className={`font-medium leading-relaxed pl-1 transition-all relative z-10 ${
                          fontSize === "sm" ? "text-sm" : fontSize === "lg" ? "text-lg sm:text-xl" : "text-base"
                        } ${
                          isLineActive 
                            ? "text-white font-bold drop-shadow-[0_0_8px_rgba(56,189,248,0.5)]" 
                            : isActive 
                            ? "text-slate-200" 
                            : "text-slate-400"
                        }`}>
                          {line.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <pre className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 text-xs sm:text-sm font-mono text-slate-300 overflow-x-auto whitespace-pre leading-relaxed shadow-inner max-h-[500px]">
          {generateChordChartTxt(song)}
        </pre>
      )}

      {/* Chord Fingering Diagram Popover Modal */}
      {selectedChordDiagram && activeChordInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-4 relative">
            <button
              onClick={() => setSelectedChordDiagram(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold text-lg font-mono">
                {selectedChordDiagram}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">{activeChordInfo.name}</h4>
                <p className="text-[11px] text-slate-400 font-mono">Guia de execução harmônica</p>
              </div>
            </div>

            {/* Guitar Fretboard Tab Visualizer */}
            <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Violão / Guitarra (Cordas E-A-D-G-B-E):
              </span>
              <div className="flex justify-between items-center text-center font-mono">
                {["6ª E", "5ª A", "4ª D", "3ª G", "2ª B", "1ª E"].map((str, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <span className="text-[9px] text-slate-500">{str}</span>
                    <span className="w-7 h-7 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center shadow-inner">
                      {activeChordInfo.frets[idx] || "0"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Piano Keys Notes */}
            <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Teclado / Piano (Notas do Acorde):
              </span>
              <div className="flex items-center gap-2">
                {activeChordInfo.piano.map((note, idx) => (
                  <span key={idx} className="px-3 py-1.5 rounded-lg bg-sky-950 border border-sky-600/50 text-sky-200 font-mono font-bold text-xs">
                    {note}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => setSelectedChordDiagram(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-all"
            >
              Fechar Dicionário
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
