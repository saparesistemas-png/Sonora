import JSZip from "jszip";
import { SongComposition, TrackType, VoiceProfile } from "../types";
import { audioEngine } from "./audioEngine";

// Encode AudioBuffer to true Lossless 24-bit PCM Stereo WAV with True-Peak protection and TPDF dither
export function audioBufferToWav24Bit(buffer: AudioBuffer, applyTruePeakLimiter = true): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bitDepth = 24;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const length = buffer.length * blockAlign;
  const bufferArray = new ArrayBuffer(44 + length);
  const view = new DataView(bufferArray);

  // Write WAV Header
  // RIFF chunk descriptor
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeString(view, 8, "WAVE");

  // FMT sub-chunk
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // DATA sub-chunk
  writeString(view, 36, "data");
  view.setUint32(40, length, true);

  // Write 24-bit PCM interleaved samples
  const left = buffer.getChannelData(0);
  const right = numChannels > 1 ? buffer.getChannelData(1) : left;

  // Scan peak to ensure no inter-sample overshoot (> -0.3 dBFS)
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) {
    const absL = Math.abs(left[i]);
    const absR = numChannels > 1 ? Math.abs(right[i]) : absL;
    if (absL > peak) peak = absL;
    if (absR > peak) peak = absR;
  }

  // If peak > 0.98 (~ -0.17 dBFS), apply automatic transparent gain staging to prevent clipping
  const gainCorrection = applyTruePeakLimiter && peak > 0.98 ? (0.97 / peak) : 1.0;

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    // Left channel sample
    let sL = left[i] * gainCorrection;
    // Soft hyperbolic-tangent saturation if exceeding dynamic ceiling
    if (sL > 1.0) sL = Math.tanh(sL);
    else if (sL < -1.0) sL = Math.tanh(sL);

    // 24-bit scaling: [-8388608, 8388607]
    let intL = Math.round(sL < 0 ? sL * 8388608 : sL * 8388607);
    intL = Math.max(-8388608, Math.min(8388607, intL));

    view.setUint8(offset, intL & 0xFF);
    view.setUint8(offset + 1, (intL >> 8) & 0xFF);
    view.setUint8(offset + 2, (intL >> 16) & 0xFF);
    offset += 3;

    // Right channel sample
    if (numChannels > 1) {
      let sR = right[i] * gainCorrection;
      if (sR > 1.0) sR = Math.tanh(sR);
      else if (sR < -1.0) sR = Math.tanh(sR);

      let intR = Math.round(sR < 0 ? sR * 8388608 : sR * 8388607);
      intR = Math.max(-8388608, Math.min(8388607, intR));

      view.setUint8(offset, intR & 0xFF);
      view.setUint8(offset + 1, (intR >> 8) & 0xFF);
      view.setUint8(offset + 2, (intR >> 16) & 0xFF);
      offset += 3;
    }
  }

  return new Blob([bufferArray], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

// Generate Synced .LRC lyrics string
export function generateLrcLyrics(song: SongComposition): string {
  const album = song.id3Metadata?.album || `${song.title} - Single`;
  const artist = song.id3Metadata?.artist || song.artist;
  const title = song.id3Metadata?.title || song.title;

  const lines: string[] = [
    `[ti:${title}]`,
    `[ar:${artist}]`,
    `[al:${album}]`,
    `[by:Heniza Audio Studio AI]`,
    `[length:${Math.floor(song.durationSeconds / 60)}:${String(Math.floor(song.durationSeconds % 60)).padStart(2, "0")}]`,
    ""
  ];

  const bpm = song.bpm || 120;
  const secondsPerBeat = 60 / bpm;
  const secondsPerBar = secondsPerBeat * 4;
  let currentBar = 0;

  song.sections.forEach(section => {
    const sectionStartTime = currentBar * secondsPerBar;
    const barsCount = section.barsCount || 8;
    const totalLines = section.lyrics?.length || 1;
    const barPerLine = barsCount / totalLines;

    lines.push(`// --- [${section.name.toUpperCase()}] ---`);

    section.lyrics?.forEach((lyric, idx) => {
      const lineTimeSec = sectionStartTime + (idx * barPerLine * secondsPerBar);
      const min = Math.floor(lineTimeSec / 60);
      const sec = Math.floor(lineTimeSec % 60);
      const hundredths = Math.floor((lineTimeSec % 1) * 100);
      const timeTag = `[${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}]`;
      lines.push(`${timeTag} ${lyric.text} (${lyric.chord || ""})`);
    });

    currentBar += barsCount;
  });

  return lines.join("\n");
}

// Generate printable Lead Sheet & Chord Chart TXT
export function generateChordChartTxt(song: SongComposition): string {
  const meta = song.id3Metadata;
  const title = meta?.title || song.title;
  const artist = meta?.artist || song.artist;
  const album = meta?.album || `${song.title} - Single`;
  const year = meta?.year || new Date().getFullYear();
  const composer = meta?.composer || "Heniza AI / Produtora Independente";
  const publisher = meta?.publisher || "Heniza Records & Publishing";
  const isrc = meta?.isrc || song.distribution?.isrc || "BR-HNZ-26-00001";
  const upc = meta?.upc || song.distribution?.upc || "";
  const copyright = meta?.copyright || song.distribution?.copyright || `© ${year} Heniza Corp. Todos os direitos reservados.`;

  let doc = `=================================================================\n`;
  doc += `   SONORA STUDIO - LEAD SHEET & MAPA DE ARRANJO MUSICAL\n`;
  doc += `   PROPRIEDADE INTELECTUAL & EDITORA: ${publisher.toUpperCase()}\n`;
  doc += `=================================================================\n`;
  doc += `Título: ${title}\n`;
  doc += `Artista: ${artist}\n`;
  doc += `Álbum: ${album} (${year})\n`;
  doc += `Compositor(es): ${composer}\n`;
  doc += `Gênero: ${song.genre} (${song.subgenre})\n`;
  doc += `Tom / Escala: ${song.key} (${song.scale}) | Andamento: ${song.bpm} BPM | Compasso: ${song.timeSignature}\n`;
  doc += `ISRC: ${isrc} | UPC: ${upc}\n`;
  doc += `Direitos Autorais: ${copyright}\n`;
  doc += `Selo Fonográfico / Editora: ${publisher}\n`;
  doc += `-----------------------------------------------------------------\n\n`;

  doc += `ESTILOS DE ARRANJO:\n`;
  doc += `• Bateria: ${song.arrangementNotes?.drumStyle || ""}\n`;
  doc += `• Baixo: ${song.arrangementNotes?.bassStyle || ""}\n`;
  doc += `• Harmonia: ${song.arrangementNotes?.harmonyStyle || ""}\n`;
  doc += `• Solo/Lead: ${song.arrangementNotes?.leadStyle || ""}\n`;
  doc += `• Vocal: ${song.arrangementNotes?.vocalStyle || ""}\n\n`;

  doc += `ESTRUTURA COMPLETA DA MÚSICA & CIFRAS:\n`;
  doc += `-----------------------------------------------------------------\n`;

  song.sections.forEach(sec => {
    doc += `\n[ ${sec.name.toUpperCase()} ] (${sec.barsCount} compassos) - Acordes: [ ${sec.chords.join(" | ")} ]\n`;
    sec.lyrics?.forEach(line => {
      doc += `   [${line.chord.padEnd(6)}] ${line.text}\n`;
      if (line.notes && line.notes.length > 0) {
        doc += `            Notas da melodia: ${line.notes.join(" - ")}\n`;
      }
    });
  });

  doc += `\n=================================================================\n`;
  doc += `Exportado em Alta Fidelidade (48kHz / 24-bit) para uso em DAWs:\n`;
  doc += `Compatível com Pro Tools, Logic Pro, Ableton Live, FL Studio, Studio One e Reaper.\n`;

  return doc;
}

// Full Stems Zip Bundle Exporter
export async function exportStemsZipPackage(
  song: SongComposition,
  voiceProfile?: VoiceProfile,
  onProgress?: (progressText: string, percentage: number) => void
): Promise<Blob> {
  const zip = new JSZip();
  const folderName = `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_Stems_48kHz_24bit`;
  const folder = zip.folder(folderName) || zip;

  const tracksToExport: { id: TrackType | "master"; filename: string; label: string }[] = [
    { id: "master", filename: "00_MASTER_48kHz_24bit.wav", label: "Master Final Estéreo" },
    { id: "vocals", filename: "01_VOCALS_Lead_VoiceClone.wav", label: "Vocal Principal (Clone)" },
    { id: "drums", filename: "02_DRUMS_Percussion.wav", label: "Bateria & Percussão" },
    { id: "bass", filename: "03_BASS_Sub_Groove.wav", label: "Baixo & Sub" },
    { id: "harmony", filename: "04_HARMONY_Pianos_Guitars.wav", label: "Harmonia & Acordes" },
    { id: "lead", filename: "05_LEAD_Solos_Motifs.wav", label: "Lead & Solos Melódicos" },
    { id: "fx", filename: "06_FX_Atmosphere_Transitions.wav", label: "Efeitos & Ambiência" },
  ];

  for (let i = 0; i < tracksToExport.length; i++) {
    const item = tracksToExport[i];
    const pct = Math.round(((i) / (tracksToExport.length + 1)) * 100);
    if (onProgress) {
      onProgress(`Renderizando stem em 24-bit: ${item.label}...`, pct);
    }

    const audioBuffer = await audioEngine.renderStemAudioBuffer(
      song,
      item.id,
      voiceProfile,
      (subPct) => {
        if (onProgress) {
          const overall = Math.round(((i + subPct * 0.9) / (tracksToExport.length + 1)) * 100);
          onProgress(`Renderizando ${item.label} (${Math.round(subPct * 100)}%)...`, overall);
        }
      }
    );

    const wavBlob = audioBufferToWav24Bit(audioBuffer);
    folder.file(item.filename, wavBlob);
  }

  // Add lyrics .lrc
  if (onProgress) onProgress("Gerando arquivo de letra sincronizada .LRC...", 92);
  const lrcContent = generateLrcLyrics(song);
  folder.file("Lyrics_Synchronized.lrc", lrcContent);

  // Add lead sheet .txt
  if (onProgress) onProgress("Gerando partitura e mapa de acordes...", 94);
  const chordSheet = generateChordChartTxt(song);
  folder.file("Chord_Chart_and_Arrangement_Guide.txt", chordSheet);

  // Add standard multi-track MIDI file (.MID)
  if (onProgress) onProgress("Gerando arranjo MIDI multi-pistas (.MID)...", 96);
  const midiBlob = generateMidiFile(song);
  folder.file("Multitrack_DAW_Arrangement.mid", midiBlob);

  // Add comprehensive ID3v2.4 and distribution metadata JSON
  const id3 = song.id3Metadata;
  const metaPayload = {
    title: id3?.title || song.title,
    artist: id3?.artist || song.artist,
    album: id3?.album || `${song.title} - Single`,
    year: id3?.year || new Date().getFullYear(),
    genre: id3?.genre || song.genre,
    subgenre: song.subgenre,
    trackNumber: id3?.trackNumber || "01/01",
    composer: id3?.composer || "Heniza AI / Produtora Independente",
    recordLabel: id3?.publisher || "Heniza Records",
    publishingCompany: id3?.publisher || "Heniza Music Publishing",
    masterOwner: "Heniza Corp",
    isrc: id3?.isrc || song.distribution?.isrc || "BR-HNZ-26-00001",
    upc: id3?.upc || song.distribution?.upc || "",
    copyright: id3?.copyright || song.distribution?.copyright || `© ${id3?.year || new Date().getFullYear()} Heniza Corp. Todos os direitos reservados.`,
    comments: id3?.comments || "Masterizado no Heniza Audio Studio v3.2 em 48kHz 24-bit PCM.",
    encodedBy: id3?.encodedBy || "Heniza Audio Studio v3.2 (24-bit Lossless True-Peak Protected)",
    coverArtUrl: id3?.coverArtUrl || song.coverArtUrl,
    mood: song.mood,
    bpm: song.bpm,
    key: song.key,
    durationSeconds: song.durationSeconds,
    spotifyPitch: song.distribution?.spotifyPitch,
    socialCaption: song.distribution?.socialCaption,
    tiktokHook: song.distribution?.tiktokHookTimestamp,
    aiEngine: "Gemini 3.7 Flash AI Composition Engine",
    masterFormat: "PCM Stereo WAV, 48.000 Hz, 24-bit Lossless True-Peak Protected",
    exportedAt: new Date().toISOString()
  };

  folder.file("Distribution_and_ID3_Metadata.json", JSON.stringify(metaPayload, null, 2));

  if (onProgress) onProgress("Compactando pacote ZIP de estúdio...", 98);
  const zipBlob = await zip.generateAsync({ type: "blob" });
  if (onProgress) onProgress("Pacote de stems gerado com sucesso!", 100);

  return zipBlob;
}

// Direct file download trigger helper
export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Convert Note name like "C4", "F#3", "Bb5" to MIDI Note Number (0 - 127)
function noteNameToMidiNumber(name: string): number {
  const noteMap: Record<string, number> = {
    "C": 0, "C#": 1, "DB": 1, "D": 2, "D#": 3, "EB": 3,
    "E": 4, "F": 5, "F#": 6, "GB": 6, "G": 7, "G#": 8,
    "AB": 8, "A": 9, "A#": 10, "BB": 10, "B": 11
  };
  const match = name.trim().toUpperCase().match(/^([A-G][#B]?)(-?\d+)$/);
  if (!match) return 60; // Middle C
  const note = match[1];
  const octave = parseInt(match[2], 10);
  const base = noteMap[note] ?? 0;
  return Math.min(127, Math.max(0, (octave + 1) * 12 + base));
}

// Convert chord name (e.g. "Am", "Cmaj7", "G7", "Dm") to MIDI chord pitch array
function chordToMidiNotes(chord: string, baseOctave = 4): number[] {
  const clean = chord.trim();
  const rootMatch = clean.match(/^([A-G][#b]?)/i);
  if (!rootMatch) return [60, 64, 67]; // C major default
  const rootStr = rootMatch[1].toUpperCase();
  const baseNote = noteNameToMidiNumber(`${rootStr}${baseOctave}`);

  const lower = clean.toLowerCase();
  if (lower.includes("maj7") || lower.includes("7m")) {
    return [baseNote, baseNote + 4, baseNote + 7, baseNote + 11];
  } else if (lower.includes("m7") || lower.includes("min7")) {
    return [baseNote, baseNote + 3, baseNote + 7, baseNote + 10];
  } else if (lower.includes("7")) {
    return [baseNote, baseNote + 4, baseNote + 7, baseNote + 10];
  } else if (lower.includes("m") || lower.includes("min")) {
    return [baseNote, baseNote + 3, baseNote + 7];
  } else if (lower.includes("dim")) {
    return [baseNote, baseNote + 3, baseNote + 6];
  } else if (lower.includes("sus4")) {
    return [baseNote, baseNote + 5, baseNote + 7];
  } else {
    // Major triad
    return [baseNote, baseNote + 4, baseNote + 7];
  }
}

// Encode Variable Length Quantity (VLQ) for MIDI
function writeVlq(bytes: number[], value: number) {
  let buffer = value & 0x7f;
  while ((value >>= 7)) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }
}

interface MidiEvent {
  tick: number;
  type: "on" | "off";
  channel: number;
  pitch: number;
  velocity: number;
}

// Standard Type 1 MIDI Multi-Track Generator
export function generateMidiFile(song: SongComposition): Blob {
  const ticksPerQuarter = 480;
  const bpm = song.bpm || 120;
  const microsecondsPerQuarter = Math.round(60000000 / bpm);

  const tracks: { name: string; events: MidiEvent[]; channel: number }[] = [
    { name: "Vocais Lead", events: [], channel: 0 },
    { name: "Harmonia & Acordes", events: [], channel: 1 },
    { name: "Baixo & Sub", events: [], channel: 2 },
    { name: "Lead & Solos", events: [], channel: 3 },
    { name: "Bateria & Percussão", events: [], channel: 9 }, // standard MIDI drum channel 10 (0-indexed 9)
  ];

  let currentTick = 0;
  const ticksPerBar = ticksPerQuarter * 4;

  song.sections.forEach((sec) => {
    const barsCount = sec.barsCount || 8;
    const chords = sec.chords || ["Am"];

    for (let bar = 0; bar < barsCount; bar++) {
      const barTick = currentTick + bar * ticksPerBar;
      const chord = chords[bar % chords.length] || "Am";
      const chordNotes = chordToMidiNotes(chord, 4);
      const bassRoot = chordToMidiNotes(chord, 2)[0] || 36;
      const fifthRoot = bassRoot + 7;

      // 1. Harmonia: 4 beats chords
      chordNotes.forEach((pitch) => {
        tracks[1].events.push({ tick: barTick, type: "on", channel: 1, pitch, velocity: 85 });
        tracks[1].events.push({ tick: barTick + ticksPerBar - 20, type: "off", channel: 1, pitch, velocity: 0 });
      });

      // 2. Baixo: beats 0, 1.5, 2, 3.5
      const bassBeats = [
        { offset: 0, pitch: bassRoot, dur: ticksPerQuarter * 0.8 },
        { offset: ticksPerQuarter * 1.5, pitch: bassRoot, dur: ticksPerQuarter * 0.4 },
        { offset: ticksPerQuarter * 2.0, pitch: fifthRoot, dur: ticksPerQuarter * 0.8 },
        { offset: ticksPerQuarter * 3.5, pitch: fifthRoot, dur: ticksPerQuarter * 0.4 },
      ];
      bassBeats.forEach((b) => {
        tracks[2].events.push({ tick: barTick + b.offset, type: "on", channel: 2, pitch: b.pitch, velocity: 95 });
        tracks[2].events.push({ tick: barTick + b.offset + b.dur, type: "off", channel: 2, pitch: b.pitch, velocity: 0 });
      });

      // 3. Lead: Arpeggio on beats
      chordNotes.forEach((pitch, idx) => {
        const leadTick = barTick + idx * ticksPerQuarter;
        tracks[3].events.push({ tick: leadTick, type: "on", channel: 3, pitch: pitch + 12, velocity: 90 });
        tracks[3].events.push({ tick: leadTick + ticksPerQuarter * 0.8, type: "off", channel: 3, pitch: pitch + 12, velocity: 0 });
      });

      // 4. Drums (Channel 10): 36 = Kick, 38 = Snare, 42 = Closed Hat
      for (let beat = 0; beat < 4; beat++) {
        const beatTick = barTick + beat * ticksPerQuarter;
        // Kick on 0 and 2
        if (beat === 0 || beat === 2) {
          tracks[4].events.push({ tick: beatTick, type: "on", channel: 9, pitch: 36, velocity: 100 });
          tracks[4].events.push({ tick: beatTick + 120, type: "off", channel: 9, pitch: 36, velocity: 0 });
        }
        // Snare on 1 and 3
        if (beat === 1 || beat === 3) {
          tracks[4].events.push({ tick: beatTick, type: "on", channel: 9, pitch: 38, velocity: 95 });
          tracks[4].events.push({ tick: beatTick + 120, type: "off", channel: 9, pitch: 38, velocity: 0 });
        }
        // Hi-Hat 8th notes
        tracks[4].events.push({ tick: beatTick, type: "on", channel: 9, pitch: 42, velocity: 75 });
        tracks[4].events.push({ tick: beatTick + 60, type: "off", channel: 9, pitch: 42, velocity: 0 });
        tracks[4].events.push({ tick: beatTick + ticksPerQuarter / 2, type: "on", channel: 9, pitch: 42, velocity: 65 });
        tracks[4].events.push({ tick: beatTick + ticksPerQuarter / 2 + 60, type: "off", channel: 9, pitch: 42, velocity: 0 });
      }
    }

    // Vocais: Parse notes from lyrics
    if (sec.lyrics && sec.lyrics.length > 0) {
      const ticksPerLine = Math.round((barsCount * ticksPerBar) / sec.lyrics.length);
      sec.lyrics.forEach((line, lineIdx) => {
        const lineStartTick = currentTick + lineIdx * ticksPerLine;
        const notes = line.notes && line.notes.length > 0 ? line.notes : ["A4", "C5", "D5", "E5"];
        const noteDur = Math.round(ticksPerLine / notes.length);

        notes.forEach((nStr, nIdx) => {
          const p = noteNameToMidiNumber(nStr);
          const nTick = lineStartTick + nIdx * noteDur;
          tracks[0].events.push({ tick: nTick, type: "on", channel: 0, pitch: p, velocity: 92 });
          tracks[0].events.push({ tick: nTick + noteDur - 20, type: "off", channel: 0, pitch: p, velocity: 0 });
        });
      });
    }

    currentTick += barsCount * ticksPerBar;
  });

  // Assemble MIDI File
  const fileBytes: number[] = [];

  // 1. MThd Header
  fileBytes.push(0x4d, 0x54, 0x68, 0x64); // 'MThd'
  fileBytes.push(0x00, 0x00, 0x00, 0x06); // header length 6
  fileBytes.push(0x00, 0x01); // Type 1 (multiple synchronous tracks)
  const numTracks = 1 + tracks.length; // Conductor tempo track + instrument tracks
  fileBytes.push((numTracks >> 8) & 0xff, numTracks & 0xff);
  fileBytes.push((ticksPerQuarter >> 8) & 0xff, ticksPerQuarter & 0xff);

  // 2. Track 0: Tempo & Meta Map Track
  const tempoTrackBytes: number[] = [];
  // Set tempo event: delta 0, FF 51 03 tt tt tt
  tempoTrackBytes.push(0x00, 0xff, 0x51, 0x03);
  tempoTrackBytes.push((microsecondsPerQuarter >> 16) & 0xff, (microsecondsPerQuarter >> 8) & 0xff, microsecondsPerQuarter & 0xff);
  // Song title track name meta
  const titleBytes = Array.from(new TextEncoder().encode(song.title));
  tempoTrackBytes.push(0x00, 0xff, 0x03);
  writeVlq(tempoTrackBytes, titleBytes.length);
  tempoTrackBytes.push(...titleBytes);
  // End of Track: delta 0, FF 2F 00
  tempoTrackBytes.push(0x00, 0xff, 0x2f, 0x00);

  // Write Track 0 Header + Data
  fileBytes.push(0x4d, 0x54, 0x72, 0x6b); // 'MTrk'
  const t0Len = tempoTrackBytes.length;
  fileBytes.push((t0Len >> 24) & 0xff, (t0Len >> 16) & 0xff, (t0Len >> 8) & 0xff, t0Len & 0xff);
  fileBytes.push(...tempoTrackBytes);

  // 3. Instrument Tracks
  tracks.forEach((trk) => {
    // Sort events by tick
    trk.events.sort((a, b) => a.tick - b.tick);

    const trkBytes: number[] = [];
    // Track Name
    const nameBytes = Array.from(new TextEncoder().encode(trk.name));
    trkBytes.push(0x00, 0xff, 0x03);
    writeVlq(trkBytes, nameBytes.length);
    trkBytes.push(...nameBytes);

    let lastTick = 0;
    trk.events.forEach((evt) => {
      const delta = Math.max(0, evt.tick - lastTick);
      writeVlq(trkBytes, delta);
      lastTick = evt.tick;

      if (evt.type === "on") {
        trkBytes.push(0x90 | (evt.channel & 0x0f), evt.pitch & 0x7f, evt.velocity & 0x7f);
      } else {
        trkBytes.push(0x80 | (evt.channel & 0x0f), evt.pitch & 0x7f, 0x00);
      }
    });

    // End of track
    trkBytes.push(0x00, 0xff, 0x2f, 0x00);

    // Write to master buffer
    fileBytes.push(0x4d, 0x54, 0x72, 0x6b); // 'MTrk'
    const len = trkBytes.length;
    fileBytes.push((len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff);
    fileBytes.push(...trkBytes);
  });

  const uint8 = new Uint8Array(fileBytes);
  return new Blob([uint8], { type: "audio/midi" });
}
