import React from "react";
import { BadgeCheck, Mic2, Music4, Sparkles } from "lucide-react";

const PLANS = [
  {
    name: "Grátis",
    price: "R$ 0",
    items: ["5 gerações por dia no motor ACE-Step", "Clipe de 30s ou música completa", "Download do áudio gerado", "Uso comercial com declaração de IA"],
    highlight: false,
  },
  {
    name: "Criador",
    price: "em breve · Pix",
    items: ["Gerações extras sem esperar o dia seguinte", "Prioridade na fila", "Clonagem da própria voz", "Capas e metadados para distribuição"],
    highlight: true,
  },
  {
    name: "Sob encomenda",
    price: "orçamento · Pix",
    items: ["Jingle para seu comércio ou marca", "Música de homenagem e aniversário", "Trilha para Reels, igrejas e eventos", "Entrega com letra e arquivo masterizado"],
    highlight: false,
  },
];

export const CommercialPanel: React.FC = () => (
  <section className="rounded-3xl border border-emerald-500/30 bg-[#040f0b]/95 p-6 space-y-5">
    <header className="space-y-1">
      <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
        <Sparkles className="text-emerald-400" /> Sonora para criadores brasileiros
      </h2>
      <p className="text-sm text-slate-400 leading-relaxed">
        Música completa cantada em português, com motor aberto ACE-Step 1.5 (licença MIT).
        Sem assinatura estrangeira, sem custo por música no plano grátis — e com a sua voz, se quiser.
      </p>
    </header>
    <div className="grid gap-4 md:grid-cols-3">
      {PLANS.map((plan) => (
        <article
          key={plan.name}
          className={`rounded-2xl border p-5 space-y-3 ${plan.highlight ? "border-emerald-400 bg-emerald-400/10" : "border-white/10 bg-black/30"}`}
        >
          <h3 className="font-bold text-white">{plan.name}</h3>
          <p className="text-emerald-300 font-black">{plan.price}</p>
          <ul className="space-y-2 text-sm text-slate-300">
            {plan.items.map((item) => (
              <li key={item} className="flex gap-2">
                <BadgeCheck size={16} className="mt-0.5 shrink-0 text-emerald-400" /> {item}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
    <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
      <p className="flex gap-2"><Mic2 className="shrink-0 text-emerald-400" size={18} /> Clone apenas a sua voz ou vozes com consentimento expresso do dono.</p>
      <p className="flex gap-2"><Music4 className="shrink-0 text-emerald-400" size={18} /> Ao publicar, declare o uso de IA na distribuidora (ex.: AI Credits da DistroKid).</p>
    </div>
    <p className="text-xs text-slate-500">
      Sonora AI Studio · HENIZA Cult · sonora.heniza.com — letra e melodia devem ser originais; não imite artistas nem use letras protegidas.
    </p>
  </section>
);
