import { SongComposition } from "../types";

export interface VideoGeneratorOptions {
  aspectRatio: "9:16" | "1:1";
  durationSeconds: number;
  includeLyrics: boolean;
  colorScheme: string[];
}

export class SocialVideoGenerator {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d")!;
  }

  public async renderVideoPreview(
    song: SongComposition,
    currentTime: number,
    aspectRatio: "9:16" | "1:1" = "9:16"
  ): Promise<string> {
    const width = aspectRatio === "9:16" ? 720 : 720;
    const height = aspectRatio === "9:16" ? 1280 : 720;
    this.canvas.width = width;
    this.canvas.height = height;

    const ctx = this.ctx;

    // 1. Dark Gradient Studio Background
    const colors = song.distribution?.coverArtColors?.length
      ? song.distribution.coverArtColors
      : ["#0f172a", "#1e1b4b", "#4338ca", "#06b6d4"];

    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, colors[0] || "#0f172a");
    bgGrad.addColorStop(0.5, colors[1] || "#1e1b4b");
    bgGrad.addColorStop(1, colors[2] || "#020617");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle grid and glowing ambient light
    ctx.save();
    ctx.globalAlpha = 0.15;
    const glow = ctx.createRadialGradient(width / 2, height * 0.4, 20, width / 2, height * 0.4, width * 0.7);
    glow.addColorStop(0, colors[colors.length - 1] || "#38bdf8");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // 3. Central Vinyl / Album Artwork Disc
    const centerX = width / 2;
    const centerY = aspectRatio === "9:16" ? height * 0.38 : height * 0.42;
    const radius = aspectRatio === "9:16" ? width * 0.32 : height * 0.28;

    // Disc Shadow
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 15;

    // Disc Body
    const discGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.1, centerX, centerY, radius);
    discGrad.addColorStop(0, "#262626");
    discGrad.addColorStop(0.5, "#0a0a0a");
    discGrad.addColorStop(0.9, "#171717");
    discGrad.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Vinyl grooves
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1.5;
    for (let r = radius * 0.45; r < radius * 0.95; r += 8) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Disc Label (Center)
    const labelRadius = radius * 0.4;
    const labelGrad = ctx.createLinearGradient(centerX - labelRadius, centerY - labelRadius, centerX + labelRadius, centerY + labelRadius);
    labelGrad.addColorStop(0, colors[1] || "#6366f1");
    labelGrad.addColorStop(1, colors[2] || "#ec4899");
    ctx.fillStyle = labelGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, labelRadius, 0, Math.PI * 2);
    ctx.fill();

    // Center Spindle Hole
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Disc Label Typography
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SONORA", centerX, centerY - 14);
    ctx.font = "10px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillText("48kHz 24-BIT", centerX, centerY + 12);

    // 4. Moving Audio Spectrum Bars
    const barCount = 48;
    const barWidth = (width * 0.8) / barCount;
    const startX = (width - width * 0.8) / 2;
    const spectrumY = aspectRatio === "9:16" ? height * 0.62 : height * 0.72;

    for (let i = 0; i < barCount; i++) {
      // Dynamic height based on time and position
      const phase = (currentTime * 4) + (i * 0.25);
      const amp = Math.sin(phase) * 0.5 + Math.cos(phase * 1.5) * 0.3 + 0.5;
      const barH = Math.max(8, amp * (aspectRatio === "9:16" ? 90 : 50));

      const barGrad = ctx.createLinearGradient(0, spectrumY - barH, 0, spectrumY);
      barGrad.addColorStop(0, colors[colors.length - 1] || "#38bdf8");
      barGrad.addColorStop(1, colors[1] || "#6366f1");
      ctx.fillStyle = barGrad;

      ctx.beginPath();
      ctx.roundRect(startX + (i * barWidth) + 2, spectrumY - barH, barWidth - 4, barH, 4);
      ctx.fill();
    }

    // 5. Song Title & Artist
    const titleY = aspectRatio === "9:16" ? height * 0.15 : height * 0.14;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${aspectRatio === "9:16" ? 36 : 28}px sans-serif`;
    ctx.fillText(song.title, centerX, titleY);

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `500 ${aspectRatio === "9:16" ? 20 : 16}px sans-serif`;
    ctx.fillText(`${song.artist} • ${song.genre}`, centerX, titleY + 38);

    // 6. Current Synchronized Lyric Line
    const activeLyric = this.findActiveLyric(song, currentTime);
    if (activeLyric) {
      const lyricY = aspectRatio === "9:16" ? height * 0.78 : height * 0.86;

      ctx.save();
      // Glow background for lyric pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
      const textMetrics = ctx.measureText(activeLyric.text);
      const pillWidth = Math.min(width * 0.9, Math.max(300, textMetrics.width + 60));
      ctx.beginPath();
      ctx.roundRect(centerX - pillWidth / 2, lyricY - 32, pillWidth, 64, 32);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Lyric Text
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(activeLyric.chord ? `[ Acorde: ${activeLyric.chord} ]` : "SONORA STUDIO", centerX, lyricY - 10);

      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${aspectRatio === "9:16" ? 22 : 18}px sans-serif`;
      ctx.fillText(`"${activeLyric.text}"`, centerX, lyricY + 16);
      ctx.restore();
    }

    // 7. Footer Quality Badge
    if (aspectRatio === "9:16") {
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "12px sans-serif";
      ctx.fillText(`ISRC: ${song.distribution?.isrc || "BR-SNR-26-001"} • MASTERING 48kHz 24-BIT`, centerX, height - 40);
    }

    return this.canvas.toDataURL("image/png");
  }

  private findActiveLyric(song: SongComposition, currentTime: number) {
    const bpm = song.bpm || 120;
    const secondsPerBeat = 60 / bpm;
    const secondsPerBar = secondsPerBeat * 4;
    let currentBar = 0;

    for (const section of song.sections) {
      const sectionStartTime = currentBar * secondsPerBar;
      const sectionBars = section.barsCount || 8;
      const sectionDuration = sectionBars * secondsPerBar;

      if (currentTime >= sectionStartTime && currentTime < sectionStartTime + sectionDuration) {
        const totalLines = section.lyrics?.length || 1;
        const lineDuration = sectionDuration / totalLines;
        const lineIndex = Math.min(totalLines - 1, Math.floor((currentTime - sectionStartTime) / lineDuration));
        return section.lyrics?.[lineIndex] || null;
      }
      currentBar += sectionBars;
    }
    return null;
  }
}

export const socialVideoGenerator = new SocialVideoGenerator();
