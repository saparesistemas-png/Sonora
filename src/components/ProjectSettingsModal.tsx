import React, { useState, useRef } from "react";
import { 
  X, 
  Settings, 
  Tag, 
  Image as ImageIcon, 
  Music, 
  User, 
  Disc, 
  Calendar, 
  Layers, 
  ShieldCheck, 
  Upload, 
  Sparkles, 
  Check, 
  RotateCcw, 
  FileText, 
  Globe, 
  Download,
  AlertCircle,
  Eye
} from "lucide-react";
import { SongComposition, ID3Metadata } from "../types";

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: SongComposition;
  onUpdateSong: (updatedSong: SongComposition) => void;
  onOpenExportModal?: () => void;
}

const PRESET_COVERS = [
  {
    id: "neon_studio",
    name: "Estúdio Neon",
    url: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "vinyl_retro",
    name: "Vinil Clássico",
    url: "https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "acoustic_vibes",
    name: "Acústico & Madeira",
    url: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "brazilian_energy",
    name: "Ritmo Brasileiro",
    url: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "synthwave_cyber",
    name: "Cyber Synthwave",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop",
  }
];

export const ProjectSettingsModal: React.FC<ProjectSettingsModalProps> = ({
  isOpen,
  onClose,
  song,
  onUpdateSong,
  onOpenExportModal,
}) => {
  // Initialize state from existing song and song.id3Metadata
  const [formData, setFormData] = useState<ID3Metadata>({
    title: song.id3Metadata?.title || song.title || "Minha Faixa Inédita",
    artist: song.id3Metadata?.artist || song.artist || "Heniza Artist & Clone IA",
    album: song.id3Metadata?.album || `${song.title || "Sonora"} - Single`,
    year: song.id3Metadata?.year || new Date().getFullYear(),
    genre: song.id3Metadata?.genre || song.genre || "Pop Brasileiro",
    trackNumber: song.id3Metadata?.trackNumber || "01/01",
    composer: song.id3Metadata?.composer || "Heniza AI / Produtora Independente",
    publisher: song.id3Metadata?.publisher || "Heniza Records & Publishing",
    copyright: song.id3Metadata?.copyright || song.distribution?.copyright || `© ${new Date().getFullYear()} Heniza Corp. Todos os direitos reservados.`,
    isrc: song.id3Metadata?.isrc || song.distribution?.isrc || "BR-HNZ-26-00001",
    upc: song.id3Metadata?.upc || song.distribution?.upc || "7891234567890",
    comments: song.id3Metadata?.comments || "Masterizado no Heniza Audio Studio v3.2 em 48kHz 24-bit PCM True Peak.",
    coverArtUrl: song.id3Metadata?.coverArtUrl || song.coverArtUrl || PRESET_COVERS[0].url,
    encodedBy: "Heniza Audio Studio v3.2 (24-bit Master Engine)",
  });

  const [activeTab, setActiveTab] = useState<"tags" | "artwork" | "isrc">("tags");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleChange = (field: keyof ID3Metadata, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Handle Cover Art File Upload (converts to base64 data URL)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Por favor, selecione um arquivo de imagem válido (PNG, JPG, WEBP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleChange("coverArtUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Auto fill standard ISRC & Streaming tags
  const handleAutoFillStandard = () => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const newIsrc = `BR-HNZ-26-${randomSuffix}`;
    const newUpc = `789${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    setFormData((prev) => ({
      ...prev,
      album: `${prev.title} - Single`,
      year: new Date().getFullYear(),
      isrc: newIsrc,
      upc: newUpc,
      publisher: "Heniza Records & Digital Distribution",
      copyright: `© ${new Date().getFullYear()} ${prev.artist}. Licenciado exclusivamente para Heniza Corp.`,
      comments: `Produzido e masterizado em 48kHz / 24-bit Lossless com Inteligência Artificial Heniza. ISRC: ${newIsrc}`,
    }));
  };

  // Save changes to Song
  const handleSave = () => {
    const updated: SongComposition = {
      ...song,
      title: formData.title,
      artist: formData.artist,
      genre: formData.genre,
      coverArtUrl: formData.coverArtUrl,
      id3Metadata: {
        ...formData,
      },
      distribution: {
        ...song.distribution,
        isrc: formData.isrc || song.distribution?.isrc,
        upc: formData.upc || song.distribution?.upc,
        copyright: formData.copyright || song.distribution?.copyright,
      },
    };

    onUpdateSong(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#050e18] border border-slate-800 rounded-3xl p-5 sm:p-7 max-w-3xl w-full shadow-2xl flex flex-col gap-6 relative max-h-[92vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          id="btn_close_id3_modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-500 p-0.5 shadow-lg flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Tag className="w-6 h-6 text-sky-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">
                Metadados ID3 & Configurações do Projeto
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-700/50 text-[10px] font-mono font-bold">
                ID3v2.4 EMBEDDED
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Personalize título, artista, álbum, ano, capa e códigos fonográficos ISRC que serão embutidos no arquivo final.
            </p>
          </div>
        </div>

        {/* Navigation Sub-Tabs */}
        <div className="flex items-center justify-between border-b border-slate-800/60 pb-2 flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("tags")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === "tags"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Tags Principais</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("artwork")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === "artwork"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Capa da Faixa (Artwork)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("isrc")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === "isrc"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ISRC & Direitos</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleAutoFillStandard}
            className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
            title="Preencher automaticamente com padrão profissional de streaming"
          >
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>Auto-Preencher Padrão</span>
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB 1: TAGS PRINCIPAIS (Artista, Álbum, Ano, Gênero) */}
        {/* ========================================================= */}
        {activeTab === "tags" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
            {/* Título da Faixa */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-indigo-400" />
                <span>Título da Faixa (Title - TIT2):</span>
              </label>
              <input
                id="input_id3_title"
                type="text"
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                placeholder="Ex: Noite de Verão"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Artista Principal */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-sky-400" />
                <span>Artista Principal (Lead Artist - TPE1):</span>
              </label>
              <input
                id="input_id3_artist"
                type="text"
                value={formData.artist}
                onChange={(e) => handleChange("artist", e.target.value)}
                placeholder="Ex: Gabriel & Voz IA"
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Álbum / EP */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-purple-400" />
                <span>Nome do Álbum ou Single (TALB):</span>
              </label>
              <input
                id="input_id3_album"
                type="text"
                value={formData.album}
                onChange={(e) => handleChange("album", e.target.value)}
                placeholder="Ex: Noite de Verão - Single"
                className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Ano de Gravação / Lançamento */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Ano de Lançamento (TYER / TDRC):</span>
              </label>
              <input
                id="input_id3_year"
                type="number"
                min="1900"
                max="2099"
                value={formData.year}
                onChange={(e) => handleChange("year", e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium font-mono"
              />
            </div>

            {/* Gênero Musical */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>Gênero Musical (TCON):</span>
              </label>
              <input
                id="input_id3_genre"
                type="text"
                value={formData.genre}
                onChange={(e) => handleChange("genre", e.target.value)}
                placeholder="Ex: Sertanejo Universitário / Pop / MPB"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Faixa Número / Total */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-rose-400" />
                <span>Número da Faixa (Track No. - TRCK):</span>
              </label>
              <input
                id="input_id3_track_no"
                type="text"
                value={formData.trackNumber || "01/01"}
                onChange={(e) => handleChange("trackNumber", e.target.value)}
                placeholder="Ex: 01/01 ou 04/12"
                className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium font-mono"
              />
            </div>

            {/* Compositor / Letrista */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                <span>Compositores & Letristas (Composer - TCOM):</span>
              </label>
              <input
                id="input_id3_composer"
                type="text"
                value={formData.composer || ""}
                onChange={(e) => handleChange("composer", e.target.value)}
                placeholder="Ex: Natanael Messias / Heniza AI Studio"
                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Comentários / Notas de DAW */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Comentários / Observações de Estúdio (COMM):
              </label>
              <textarea
                id="input_id3_comments"
                rows={2}
                value={formData.comments || ""}
                onChange={(e) => handleChange("comments", e.target.value)}
                placeholder="Notas de mixagem, masterização ou créditos de produção..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-slate-300"
              />
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: CAPA DA FAIXA (ARTWORK / APIC ID3 TAG) */}
        {/* ========================================================= */}
        {activeTab === "artwork" && (
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-start animate-fade-in">
            
            {/* Large Cover Preview Card */}
            <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-2xl overflow-hidden border-2 border-indigo-500/50 shadow-2xl shrink-0 group bg-slate-950 flex items-center justify-center">
              {formData.coverArtUrl ? (
                <img
                  src={formData.coverArtUrl}
                  alt={formData.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-600">
                  <ImageIcon className="w-12 h-12" />
                  <span className="text-xs">Sem Capa</span>
                </div>
              )}

              {/* ID3 Tag Overlay Badge */}
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md border border-indigo-500/40 text-[9px] font-mono text-indigo-300 font-bold">
                APIC / COVER 3000x3000px
              </div>

              {/* Title & Artist overlay at bottom */}
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent">
                <span className="text-xs font-bold text-white block truncate">{formData.title}</span>
                <span className="text-[10px] text-slate-300 block truncate">{formData.artist}</span>
              </div>
            </div>

            {/* Artwork Controls & Presets */}
            <div className="flex flex-col gap-4 w-full">
              <div>
                <h4 className="text-sm font-bold text-white mb-1">
                  Selecione ou Envie a Capa da Faixa
                </h4>
                <p className="text-xs text-slate-400">
                  A capa será incorporada como tag de imagem oficial (ID3v2 APIC) e exportada no pacote de estúdio em 3000x3000px.
                </p>
              </div>

              {/* Upload Button */}
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-indigo-600/30"
                >
                  <Upload className="w-4 h-4" />
                  <span>Fazer Upload de Imagem (PC)</span>
                </button>
              </div>

              {/* Direct URL Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">
                  Ou cole o link direto da imagem (URL):
                </label>
                <input
                  id="input_id3_cover_url"
                  type="url"
                  value={formData.coverArtUrl || ""}
                  onChange={(e) => handleChange("coverArtUrl", e.target.value)}
                  placeholder="https://exemplo.com/minha-capa.jpg"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono"
                />
              </div>

              {/* Preset Gallery */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400">
                  Modelos de Capa Profissionais Prontos:
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PRESET_COVERS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleChange("coverArtUrl", preset.url)}
                      className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        formData.coverArtUrl === preset.url
                          ? "border-emerald-400 shadow-md shadow-emerald-500/30 scale-105"
                          : "border-slate-800 hover:border-slate-600 opacity-70 hover:opacity-100"
                      }`}
                      title={preset.name}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                      {formData.coverArtUrl === preset.url && (
                        <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                          <Check className="w-4 h-4 text-emerald-400" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ISRC, UPC & DIREITOS AUTORAIS */}
        {/* ========================================================= */}
        {activeTab === "isrc" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
            {/* Código ISRC */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Código ISRC Oficial (TSRC):</span>
              </label>
              <input
                id="input_id3_isrc"
                type="text"
                value={formData.isrc || ""}
                onChange={(e) => handleChange("isrc", e.target.value)}
                placeholder="Ex: BR-HNZ-26-00001"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-emerald-300 font-mono font-bold"
              />
              <span className="text-[10px] text-slate-500 block">
                Padrão fonográfico de identificação internacional para Spotify, Apple Music e ECAD.
              </span>
            </div>

            {/* Código UPC / EAN */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-400" />
                <span>Código UPC / Código de Barras:</span>
              </label>
              <input
                id="input_id3_upc"
                type="text"
                value={formData.upc || ""}
                onChange={(e) => handleChange("upc", e.target.value)}
                placeholder="Ex: 7891234567890"
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-sky-300 font-mono"
              />
              <span className="text-[10px] text-slate-500 block">
                Código de barras do produto digital do Single / Álbum.
              </span>
            </div>

            {/* Selo / Gravadora */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-purple-400" />
                <span>Gravadora / Editora (Publisher - TPUB):</span>
              </label>
              <input
                id="input_id3_publisher"
                type="text"
                value={formData.publisher || ""}
                onChange={(e) => handleChange("publisher", e.target.value)}
                placeholder="Ex: Heniza Records"
                className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>

            {/* Software Codificador */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Codificador / Engine (TSSE):
              </label>
              <input
                id="input_id3_encoded_by"
                type="text"
                disabled
                value={formData.encodedBy || "Heniza Audio Studio v3.2"}
                className="w-full bg-slate-950/60 border border-slate-800 text-slate-500 rounded-xl px-3.5 py-2.5 text-sm font-mono cursor-not-allowed"
              />
            </div>

            {/* Copyright & Fonograma */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Aviso Legal de Copyright (TCOP):</span>
              </label>
              <input
                id="input_id3_copyright"
                type="text"
                value={formData.copyright || ""}
                onChange={(e) => handleChange("copyright", e.target.value)}
                placeholder="Ex: © 2026 Heniza Corp. Todos os direitos reservados."
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-white font-medium"
              />
            </div>
          </div>
        )}

        {/* Live ID3 Tag Summary Pill */}
        <div className="bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-700 shrink-0 bg-slate-900">
              {formData.coverArtUrl ? (
                <img src={formData.coverArtUrl} alt="Thumb" className="w-full h-full object-cover" />
              ) : (
                <Music className="w-4 h-4 m-2 text-slate-500" />
              )}
            </div>
            <div className="truncate">
              <span className="text-white font-bold block truncate">{formData.title}</span>
              <span className="text-[11px] text-slate-400 block truncate">
                {formData.artist} • {formData.album} ({formData.year}) • {formData.genre}
              </span>
            </div>
          </div>
          <span className="px-2 py-1 rounded bg-slate-900 font-mono text-[10px] text-emerald-400 border border-emerald-900/60 shrink-0">
            {formData.isrc || "ISRC PRONTO"}
          </span>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-4 flex-wrap gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-2">
            {onOpenExportModal && (
              <button
                type="button"
                onClick={() => {
                  handleSave();
                  setTimeout(() => {
                    if (onOpenExportModal) onOpenExportModal();
                  }, 200);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Salvar & Ir para Exportação</span>
              </button>
            )}

            <button
              id="btn_save_id3_metadata"
              type="button"
              onClick={handleSave}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg ${
                savedSuccess
                  ? "bg-emerald-500 text-slate-950 shadow-emerald-500/30 scale-98"
                  : "bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white shadow-indigo-600/30"
              }`}
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Metadados Salvos!</span>
                </>
              ) : (
                <>
                  <Tag className="w-4 h-4" />
                  <span>Salvar Metadados ID3</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
