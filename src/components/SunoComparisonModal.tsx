import React, { useState } from "react";
import { 
  Check, 
  X, 
  Sparkles, 
  Zap, 
  Sliders, 
  Mic2, 
  Layers, 
  Music, 
  Download, 
  Share2, 
  ShieldCheck,
  Disc,
  ArrowRight,
  Headphones,
  Cpu
} from "lucide-react";

interface SunoComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FeatureComparison {
  category: string;
  feature: string;
  suno: {
    status: boolean | "limited";
    desc: string;
  };
  sonora: {
    status: true;
    desc: string;
    badge?: string;
  };
}

const COMPARISONS: FeatureComparison[] = [
  {
    category: "Arquitetura & Mixagem",
    feature: "DAW Multi-Pistas em Tempo Real",
    suno: {
      status: false,
      desc: "Gera arquivo único achatado (Flat Audio). Não é possível alterar volume de um instrumento específico nem silenciar canais.",
    },
    sonora: {
      status: true,
      desc: "DAW Completa com 6 pistas independentes: Faders de ganho, Pan estéreo (-100% a +100%), Solo/Mute e VU meters em tempo real.",
      badge: "Exclusivo Sonora",
    },
  },
  {
    category: "Mixagem & Masterização",
    feature: "Processadores de Estúdio (EQ, Reverb, Compressor)",
    suno: {
      status: false,
      desc: "Zero controle de processamento de áudio ou equalização pós-geração.",
    },
    sonora: {
      status: true,
      desc: "EQ paramétrico de 3 bandas por canal, Reverb convolutivo estéreo, Compressor de dinâmica e presets de masterização (-14 LUFS).",
      badge: "Grau de Estúdio",
    },
  },
  {
    category: "Voz & Clonagem",
    feature: "Laboratório de Clonagem Vocal & Formantes",
    suno: {
      status: false,
      desc: "Vozes aleatórias de IA sem possibilidade de calibrar formantes, timbre ou usar a sua própria voz.",
    },
    sonora: {
      status: true,
      desc: "Clonagem de voz via microfone/amostras, ajuste fino de formantes (F1, F2, F3), controle de vibrato e velocidade de Auto-Tune (0ms a 40ms).",
      badge: "Voz Personalizada",
    },
  },
  {
    category: "Qualidade de Áudio",
    feature: "Resolução e Fidelidade de Saída",
    suno: {
      status: "limited",
      desc: "Áudio com compressão e artefatos de modelo neural, com teto em 16-bit mp3/wav.",
    },
    sonora: {
      status: true,
      desc: "Áudio Lossless 24-Bit / 48.000 Hz Linear PCM com renderização interna float32 e proteção True-Peak anti-clipping (-0.3 dBTP).",
      badge: "24-Bit / 48kHz",
    },
  },
  {
    category: "Exportação Profissional",
    feature: "Stems 100% Isolados em WAV 24-Bit",
    suno: {
      status: "limited",
      desc: "Cobra créditos adicionais por separação simples (geralmente apenas 2 faixas: vocal e instrumental com vazamento de fase).",
    },
    sonora: {
      status: true,
      desc: "Exportação em 1 clique do pacote completo em ZIP com stems isoladas (Vocal, Bateria, Baixo, Harmonia, Lead, FX, Acapella e Instrumental).",
      badge: "Zero Bleed",
    },
  },
  {
    category: "MIDI & Integração DAW",
    feature: "Exportação de Arranjo MIDI Tipo 1 (.MID)",
    suno: {
      status: false,
      desc: "Não gera nem exporta arquivos MIDI das notas e compassos da música.",
    },
    sonora: {
      status: true,
      desc: "Gera arquivo .MID Type 1 com notas, durações e canais mapeados para carregar em Pro Tools, Logic, Reaper, Ableton e FL Studio com seus VSTs.",
      badge: "MIDI Type 1",
    },
  },
  {
    category: "Harmonia & Teleprompter",
    feature: "Transpositor de Tom & Dicionário de Acordes",
    suno: {
      status: false,
      desc: "Exibe apenas o texto estático da letra, sem cifras funcionais nem transposição.",
    },
    sonora: {
      status: true,
      desc: "Transposição de tom em tempo real (±11 semitons), dicionário com tablaturas para violão e notas no teclado, teleprompter e exportação .LRC.",
      badge: "Músico-Centric",
    },
  },
  {
    category: "Vídeo & Marketing",
    feature: "Gerador de Vídeos para Redes Sociais (9:16)",
    suno: {
      status: false,
      desc: "Apenas player comum de áudio.",
    },
    sonora: {
      status: true,
      desc: "Criação de vídeos automáticos em formato vertical (TikTok, Reels, Shorts) com espectrograma de áudio e legendas sincronizadas.",
      badge: "Viral Ready",
    },
  },
  {
    category: "Distribuição",
    feature: "Hub de Metadados DSP & ISRC",
    suno: {
      status: false,
      desc: "Nenhum auxílio de metadados de distribuição oficial.",
    },
    sonora: {
      status: true,
      desc: "Geração de ISRC, UPC, arte de capa 3000x3000px, Pitch para curadores do Spotify e pacote JSON pronto para DistroKid, TuneCore e ONErpm.",
      badge: "Distribuição Pronta",
    },
  },
  {
    category: "Portabilidade",
    feature: "Compilação para Aplicativo Android (APK / PWA)",
    suno: {
      status: false,
      desc: "Apenas website fechado com dependência de assinatura recorrente.",
    },
    sonora: {
      status: true,
      desc: "Exportação em 1 clique de PWA instalável offline e pacote APK para Android com reprodução em background no celular.",
      badge: "App Nativo",
    },
  },
];

export const SunoComparisonModal: React.FC<SunoComparisonModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  if (!isOpen) return null;

  const categories = ["all", "Arquitetura & Mixagem", "Voz & Clonagem", "Qualidade de Áudio", "Exportação Profissional", "MIDI & Integração DAW"];
  const filtered = selectedFilter === "all" ? COMPARISONS : COMPARISONS.filter(c => c.category === selectedFilter);

  return (
    <div id="suno_comparison_modal" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Zap className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Sonora AI Music Studio <span className="text-sky-400">vs.</span> Suno AI
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                  100% Controle & Superioridade
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Por que o Sonora entrega uma experiência infinitamente superior para compositores, produtores e artistas independentes.
              </p>
            </div>
          </div>

          <button
            id="btn_close_suno_comparison"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filters */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedFilter(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedFilter === cat
                  ? "bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/20"
                  : "bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800"
              }`}
            >
              {cat === "all" ? "Todas as Categorias (10)" : cat}
            </button>
          ))}
        </div>

        {/* Comparison Table / Cards */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          
          {/* Quick Value Highlights Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 flex items-start gap-3">
              <Sliders className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-indigo-200 uppercase">DAW & Mixagem Real</h4>
                <p className="text-[11px] text-slate-300">Chega de áudio travado. Ajuste volumes, equalizadores, pan e solo/mute em tempo real.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-sky-950/30 border border-sky-500/30 flex items-start gap-3">
              <Headphones className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-sky-200 uppercase">24-Bit / 48kHz WAV & MIDI</h4>
                <p className="text-[11px] text-slate-300">Exporte stems sem perda e arquivos MIDI Type 1 prontos para sua DAW profissional.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-start gap-3">
              <Mic2 className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-200 uppercase">Sua Própria Voz (Clone)</h4>
                <p className="text-[11px] text-slate-300">Personalize formantes F1/F2, vibrato e Auto-Tune calibrado para a sua assinatura vocal.</p>
              </div>
            </div>
          </div>

          {/* Comparison Cards List */}
          <div className="flex flex-col gap-3">
            {filtered.map((item, idx) => (
              <div 
                key={idx}
                className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{item.feature}</span>
                    <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">[{item.category}]</span>
                  </div>
                  {item.sonora.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-950 border border-sky-600/40 text-sky-300">
                      {item.sonora.badge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  
                  {/* Suno Column */}
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-rose-950/40 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                        Suno AI (Limitações):
                      </span>
                      <span className="text-[11px] font-bold text-rose-400 flex items-center gap-1">
                        <X className="w-3.5 h-3.5" />
                        {item.suno.status === "limited" ? "Muito Limitado" : "Não possui"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {item.suno.desc}
                    </p>
                  </div>

                  {/* Sonora Column */}
                  <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-950/40 to-sky-950/40 border border-sky-500/40 flex flex-col gap-1.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                        Sonora AI Studio:
                      </span>
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Totalmente Suportado
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed font-medium">
                      {item.sonora.desc}
                    </p>
                  </div>

                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Todos os recursos do Sonora estão desbloqueados e ativos no seu estúdio.</span>
          </div>

          <button
            id="btn_continue_with_sonora"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-sky-500/20"
          >
            <span>Explorar Recursos no Sonora</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
