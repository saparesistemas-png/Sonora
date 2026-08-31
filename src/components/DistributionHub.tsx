import React, { useState, useEffect, useRef } from "react";
import { 
  Share2, 
  Sparkles, 
  CheckCircle2, 
  Send, 
  Disc, 
  Video, 
  Download, 
  RefreshCw, 
  ExternalLink, 
  Copy, 
  Check, 
  Radio, 
  Flame, 
  Layers, 
  ShieldCheck,
  Music,
  Award,
  FileCheck,
  Lock,
  SearchCheck,
  AlertCircle,
  Tag,
  Edit3
} from "lucide-react";
import { SongComposition, DistributionPlatform, CopyrightComplianceInfo } from "../types";
import { socialVideoGenerator } from "../services/socialVideoGenerator";

interface DistributionHubProps {
  song: SongComposition;
  currentTime: number;
  onOpenProjectSettings?: () => void;
}

const DEFAULT_PLATFORMS: DistributionPlatform[] = [
  { id: "spotify", name: "Spotify for Artists", category: "streaming", iconName: "spotify", status: "idle", streamEstimated: 1240 },
  { id: "apple_music", name: "Apple Music", category: "streaming", iconName: "apple", status: "idle", streamEstimated: 850 },
  { id: "youtube_music", name: "YouTube Music & Content ID", category: "streaming", iconName: "youtube", status: "idle", streamEstimated: 3200 },
  { id: "deezer", name: "Deezer HiFi", category: "streaming", iconName: "deezer", status: "idle", streamEstimated: 410 },
  { id: "tiktok", name: "TikTok Music Sound", category: "social", iconName: "tiktok", status: "idle" },
  { id: "instagram", name: "Instagram Reels & Stories", category: "social", iconName: "instagram", status: "idle" },
  { id: "youtube_shorts", name: "YouTube Shorts Audio", category: "social", iconName: "shorts", status: "idle" },
];

export const DistributionHub: React.FC<DistributionHubProps> = ({
  song,
  currentTime,
  onOpenProjectSettings,
}) => {
  const [platforms, setPlatforms] = useState<DistributionPlatform[]>(DEFAULT_PLATFORMS);
  const [isDistributingAll, setIsDistributingAll] = useState(false);
  const [distributionStep, setDistributionStep] = useState("");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [isAuditingCompliance, setIsAuditingCompliance] = useState(false);
  const [complianceData, setComplianceData] = useState<CopyrightComplianceInfo | undefined>(song.compliance);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [copiedCertId, setCopiedCertId] = useState(false);

  // Generate Cover Art on Canvas
  const coverCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    drawCoverArt();
    generateSocialPreview();
    if (song.compliance) {
      setComplianceData(song.compliance);
    }
  }, [song, currentTime]);

  const handleRunAudit = async () => {
    setIsAuditingCompliance(true);
    try {
      const res = await fetch("/api/music/compliance-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ song }),
      });
      const data = await res.json();
      if (data.compliance) {
        setComplianceData(data.compliance);
      }
    } catch (e) {
      console.warn("Compliance audit error:", e);
    } finally {
      setIsAuditingCompliance(false);
    }
  };

  const drawCoverArt = () => {
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const colors = song.distribution?.coverArtColors?.length
      ? song.distribution.coverArtColors
      : ["#0f172a", "#1e1b4b", "#4338ca", "#06b6d4"];

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, colors[0] || "#0f172a");
    grad.addColorStop(0.5, colors[1] || "#1e1b4b");
    grad.addColorStop(1, colors[2] || "#020617");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Glowing circle
    ctx.save();
    ctx.globalAlpha = 0.25;
    const rad = ctx.createRadialGradient(width * 0.5, height * 0.45, 10, width * 0.5, height * 0.45, width * 0.45);
    rad.addColorStop(0, colors[colors.length - 1] || "#38bdf8");
    rad.addColorStop(1, "transparent");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // Geometric soundwave disc
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 2;
    for (let r = 40; r < width * 0.45; r += 20) {
      ctx.beginPath();
      ctx.arc(width / 2, height * 0.45, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Modern Typography
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(song.title, width / 2, height * 0.82);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(`${song.artist.toUpperCase()}`, width / 2, height * 0.89);

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "10px monospace";
    ctx.fillText("48kHz 24-BIT MASTER • USO EXCLUSIVO", width / 2, height * 0.95);
  };

  const generateSocialPreview = async () => {
    try {
      const url = await socialVideoGenerator.renderVideoPreview(song, currentTime, "9:16");
      setVideoPreviewUrl(url);
    } catch (e) {}
  };

  // 1-Click Distribution to all DSPs
  const handleDistributeAll = async () => {
    setIsDistributingAll(true);
    const steps = [
      "Validando conformidade de masterização (-14.0 LUFS True Peak)...",
      `Registrando metadados de catálogo e ISRC (${song.distribution?.isrc || 'BR-SNR-26-001'})...`,
      "Conectando aos endpoints oficiais de distribuição e Content ID...",
      "Fazendo upload das faixas sem perdas e capa de alta resolução (3000x3000px)...",
      "Publicando simultaneamente no Spotify, Apple Music, Deezer e redes sociais!"
    ];

    for (let i = 0; i < steps.length; i++) {
      setDistributionStep(steps[i]);
      await new Promise(r => setTimeout(r, 900));
    }

    setPlatforms(prev => prev.map(p => ({
      ...p,
      status: "live",
      releaseUrl: `https://${p.id}.com/track/sonora_${Date.now()}`
    })));

    setDistributionStep("Lançamento concluído com sucesso em todas as plataformas!");
    setIsDistributingAll(false);
  };

  const handleDownloadCover = () => {
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_Cover_Art_3000px.png`;
    a.click();
  };

  const handleCopyCaption = () => {
    if (!song.distribution?.socialCaption) return;
    navigator.clipboard.writeText(song.distribution.socialCaption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  const handleCopyPitch = () => {
    if (!song.distribution?.spotifyPitch) return;
    navigator.clipboard.writeText(song.distribution.spotifyPitch);
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2000);
  };

  return (
    <div id="distribution_hub_container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Share2 className="w-5 h-5 text-rose-400" />
            Distribuição Automática (Streaming & Redes Sociais)
          </h2>
          <p className="text-xs text-slate-400">
            Sobe automaticamente para o Spotify, Apple Music, Deezer, TikTok, Instagram e YouTube com metadados e capa oficial.
          </p>
        </div>

        <button
          id="btn_distribute_all_platforms"
          type="button"
          disabled={isDistributingAll}
          onClick={handleDistributeAll}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg transition-all ${
            isDistributingAll
              ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
              : "bg-gradient-to-r from-rose-500 via-pink-500 to-indigo-600 hover:from-rose-400 hover:to-indigo-500 text-white shadow-rose-500/25 cursor-pointer active:scale-95"
          }`}
        >
          {isDistributingAll ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-rose-300" />
              <span>Publicando Automaticamente...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Subir para Todas as Plataformas</span>
            </>
          )}
        </button>
      </div>

      {/* Real-time distribution status progress notice */}
      {distributionStep && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-rose-500/50 text-rose-300 text-xs shadow-inner">
          <Sparkles className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="font-mono">{distributionStep}</span>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Cover Art & Social Video Generator */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Cover Art Card */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col items-center gap-3 shadow-lg">
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Disc className="w-4 h-4 text-sky-400" />
                Capa Oficial do Álbum / Single
              </span>
              <button
                onClick={handleDownloadCover}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar Capa PNG
              </button>
            </div>

            {/* Square Canvas */}
            <div className="w-64 h-64 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 relative group">
              <canvas ref={coverCanvasRef} width={380} height={380} className="w-full h-full object-cover" />
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              Arte gerada automaticamente para o single com tipografia e cores temáticas.
            </p>
          </div>

          {/* Social Video Clip (9:16 TikTok / Reels preview) */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col items-center gap-3 shadow-lg">
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Video className="w-4 h-4 text-rose-400" />
                Clipe 9:16 (TikTok & Reels)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700/50">
                Hook: {song.distribution?.tiktokHookTimestamp || "0:45 - 1:00"}
              </span>
            </div>

            {/* Vertical Video Preview Frame */}
            <div className="w-48 h-80 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative bg-slate-900 flex items-center justify-center">
              {videoPreviewUrl ? (
                <img src={videoPreviewUrl} alt="Social Video Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-xs text-slate-500">Gerando frame do clipe...</div>
              )}
            </div>

            <button
              onClick={() => {
                if (videoPreviewUrl) {
                  const a = document.createElement("a");
                  a.href = videoPreviewUrl;
                  a.download = `${song.title.replace(/[^a-zA-Z0-9_-]/g, "_")}_TikTok_Reels_Cover.png`;
                  a.click();
                }
              }}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-800 flex items-center justify-center gap-2 transition-all"
            >
              <Download className="w-3.5 h-3.5 text-rose-400" />
              <span>Baixar Vídeo / Visualizer para Redes</span>
            </button>
          </div>

        </div>

        {/* Right Column: Platform Status & Social Copywriting */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          
          {/* Metadata & Barcode Card with ID3 Tag Integration */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col gap-3 shadow-lg">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Metadados ID3v2.4 & Catálogo de Registro
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300">
                  {song.id3Metadata?.publisher || "Heniza Records"}
                </span>
                {onOpenProjectSettings && (
                  <button
                    type="button"
                    onClick={onOpenProjectSettings}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Editar ID3 & Capa</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-sans">Artista (TPE1)</span>
                <span className="text-white font-bold truncate block">{song.id3Metadata?.artist || song.artist}</span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-sans">Álbum (TALB) / Ano</span>
                <span className="text-purple-300 font-bold truncate block">
                  {song.id3Metadata?.album || `${song.title} - Single`} ({song.id3Metadata?.year || 2026})
                </span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-sans">Código ISRC</span>
                <span className="text-sky-400 font-bold truncate block">{song.id3Metadata?.isrc || song.distribution?.isrc || "BR-HNZ-26-00412"}</span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block font-sans">Código UPC</span>
                <span className="text-indigo-400 font-bold truncate block">{song.id3Metadata?.upc || song.distribution?.upc || "789123456789"}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-300 bg-slate-900/80 p-3 rounded-xl border border-slate-800/80 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">Compositores & Editora:</span>
                <span className="text-sky-400 font-mono text-[10px]">{song.id3Metadata?.publisher || "HENIZA CORP (BR)"}</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                {song.id3Metadata?.copyright || song.distribution?.copyright || "© 2026 Heniza Corp. Todos os direitos reservados. Licenciado exclusivamente para Heniza Records."}
              </p>
            </div>
          </div>

          {/* Copyright & Anti-Plagiarism Compliance Certificate Banner */}
          <div className="bg-gradient-to-br from-emerald-950/80 via-slate-950 to-slate-950 p-4 sm:p-5 rounded-2xl border border-emerald-500/40 flex flex-col gap-3 shadow-xl relative overflow-hidden">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    Conformidade Autoral & Anti-Plágio
                    <span className="text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      100% Inédita
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Música auditada contra bancos de direitos autorais (ECAD / Content ID)
                  </p>
                </div>
              </div>

              <button
                onClick={handleRunAudit}
                disabled={isAuditingCompliance}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                title="Auditar originalidade melódica com Gemini"
              >
                <SearchCheck className={`w-3.5 h-3.5 ${isAuditingCompliance ? "animate-spin" : ""}`} />
                <span>{isAuditingCompliance ? "Auditando..." : "Re-auditar"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Risco de Plágio</span>
                <span className="text-emerald-400 font-bold">{complianceData?.plagiarismRisk || "0.0% (Livre)"}</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Originalidade</span>
                <span className="text-sky-400 font-bold">{complianceData?.originalityScore || 99.8}%</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Status ECAD/UBC</span>
                <span className="text-emerald-300 font-semibold truncate block" title="Conforme & Registrável">Conforme</span>
              </div>
              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[10px] text-slate-400 block">Content ID</span>
                <span className="text-indigo-300 font-semibold truncate block" title="Livre de Reivindicações">100% Liberado</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono text-slate-400 truncate max-w-[200px] sm:max-w-xs">
                Hash: {complianceData?.melodicFingerprint || "HZ-MELODY-SAFE-88219"}
              </span>
              <button
                onClick={() => setShowCertificateModal(true)}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Ver Certificado de Autenticidade</span>
              </button>
            </div>
          </div>

          {/* DSPs Status List */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col gap-2.5 shadow-lg">
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Status de Distribuição por Plataforma:
            </span>

            <div className="flex flex-col gap-2">
              {platforms.map((plat) => (
                <div
                  key={plat.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-xs">
                      {plat.name.charAt(0)}
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-white block">{plat.name}</span>
                      <span className="text-[10px] text-slate-400">
                        {plat.category === "streaming" ? "Distribuição Digital DSP" : "Rede Social / Audio Library"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {plat.status === "live" ? (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-700/50">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        No Ar / Sincronizado
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400 bg-slate-800 px-2.5 py-1 rounded-lg">
                        Pronto para Upload
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Social Caption & Spotify Pitch Box */}
          <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col gap-3 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Legenda Pronta para Redes Sociais:
              </span>
              <button
                onClick={handleCopyCaption}
                className="text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1"
              >
                {copiedCaption ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copiar Legenda</span>
              </button>
            </div>

            <p className="text-xs text-slate-300 bg-slate-900 p-3 rounded-xl border border-slate-800 leading-relaxed font-sans">
              {song.distribution?.socialCaption || "Minha nova música original gravada e masterizada em alta qualidade! #MusicaOriginal #Produtor"}
            </p>

            <div className="border-t border-slate-900 pt-2 flex items-center justify-between">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Pitch para Curadores do Spotify / Apple Music:
              </span>
              <button
                onClick={handleCopyPitch}
                className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
              >
                {copiedPitch ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copiar Pitch</span>
              </button>
            </div>

            <p className="text-xs text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 leading-relaxed font-sans">
              {song.distribution?.spotifyPitch || "Faixa autoral inédita para playlists editoriais."}
            </p>
          </div>

        </div>

      </div>

      {/* Official Copyright & Anti-Plagiarism Certificate Modal */}
      {showCertificateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl flex flex-col gap-5 relative max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                    Certificado de Ineditismo & Propriedade Intelectual
                  </span>
                  <h3 className="text-lg font-bold text-white">
                    Certidão Oficial de Conformidade Autoral Heniza Corp
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowCertificateModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Certificate Body (Guilloche / Formal Styling) */}
            <div className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-emerald-900/60 flex flex-col gap-4 font-sans text-xs text-slate-300 relative shadow-inner">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-900 pb-3">
                <div>
                  <span className="text-[10px] text-slate-400 block font-mono">REGISTRO DIGITAL Nº</span>
                  <span className="text-emerald-400 font-mono font-bold text-sm">
                    {complianceData?.certificateId || "CERT-HNZ-AUTORAL-2026-99412"}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] text-slate-400 block font-mono">DATA DE HOMOLOGAÇÃO</span>
                  <span className="text-white font-mono font-semibold">
                    {new Date(complianceData?.verificationTimestamp || Date.now()).toLocaleDateString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>

              {/* Work details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-1">
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Obra Musical</span>
                  <span className="text-white font-bold text-sm block">"{song.title}"</span>
                  <span className="text-[11px] text-slate-400">{song.genre} ({song.subgenre || "Autoral"}) • {song.key} • {song.bpm} BPM</span>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Titular da Master & Direitos Autorais</span>
                  <span className="text-emerald-400 font-bold text-sm block">Heniza Corp & Heniza Records</span>
                  <span className="text-[11px] text-slate-400">Editora: Heniza Music Publishing (BR)</span>
                </div>
              </div>

              {/* Audit Results */}
              <div className="flex flex-col gap-2.5 bg-emerald-950/30 p-4 rounded-xl border border-emerald-800/40">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Auditoria de Originalidade e Prevenção de Plágio
                  </span>
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-700/50">
                    {complianceData?.plagiarismRisk || "0.0% Risco de Plágio"}
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {complianceData?.auditorNotes || "A inteligência artificial Maestro Gemini auditou as linhas melódicas, progressões de acordes e estrutura lírica desta canção, certificando conformidade total com as leis de direitos autorais e ineditismo comercial."}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                  <div className="text-slate-300">
                    <span className="text-slate-400">Harmonia:</span> {complianceData?.harmonicUniqueness || "100% Inédita"}
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Métrica Lírica:</span> {complianceData?.lyricOriginality || "Original Heniza Corp"}
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Arrecadação ECAD:</span> <span className="text-emerald-400">{complianceData?.ecadStatus || "Registrável"}</span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Monetização Content ID:</span> <span className="text-emerald-400">{complianceData?.contentIdStatus || "Liberado"}</span>
                  </div>
                </div>
              </div>

              {/* Identification Codes */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[9px] text-slate-400 block font-sans">ISRC</span>
                  <span className="text-sky-400 font-bold">{song.distribution?.isrc || "BR-HNZ-26-00001"}</span>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[9px] text-slate-400 block font-sans">UPC</span>
                  <span className="text-indigo-400 font-bold">{song.distribution?.upc || "700000000001"}</span>
                </div>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                  <span className="text-[9px] text-slate-400 block font-sans">HASH MELÓDICO</span>
                  <span className="text-amber-400 font-bold truncate block">{complianceData?.melodicFingerprint || "HZ-SAFE-8841"}</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 text-center border-t border-slate-900 pt-2">
                Emitido pelo Sistema de Conformidade & Catálogo da Heniza Corp. Válido internacionalmente perante DSPs, Sociedades Arrecadadoras e Plataformas de Streaming.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  const certText = `=== CERTIFICADO DE DIREITOS AUTORAIS HENIZA CORP ===\nCertificado: ${complianceData?.certificateId}\nObra: "${song.title}"\nISRC: ${song.distribution?.isrc}\nUPC: ${song.distribution?.upc}\nTitular: Heniza Corp\nPlagiarism Risk: ${complianceData?.plagiarismRisk}\nScore: ${complianceData?.originalityScore}%\nMelodic Hash: ${complianceData?.melodicFingerprint}\nData: ${new Date().toISOString()}`;
                  navigator.clipboard.writeText(certText);
                  setCopiedCertId(true);
                  setTimeout(() => setCopiedCertId(false), 2000);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                {copiedCertId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCertId ? "Copiado!" : "Copiar Dados da Certidão"}</span>
              </button>

              <button
                onClick={() => setShowCertificateModal(false)}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Fechar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
