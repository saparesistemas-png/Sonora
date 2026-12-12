import React, { useState } from "react";
import { BadgeCheck, Check, Copy, Mic2, Music4, Sparkles } from "lucide-react";
import { InstallAppButton } from "./InstallAppButton";
import { SongVaultPanel } from "./SongVaultPanel";

const PLANS = [
  {
    name: "Grátis",
    price: "R$ 0",
    items: ["3 músicas completas grátis por mês", "Motor ACE-Step, download liberado", "Download do áudio gerado", "Uso comercial com declaração de IA"],
    highlight: false,
  },
  {
    name: "Música avulsa",
    price: "R$ 1,99 via Pix",
    items: ["1 música completa, sem assinatura", "Download liberado", "Uso comercial com declaração de IA", "Ideal para testar antes do plano mensal"],
    highlight: false,
  },
  {
    name: "Criador",
    price: "R$ 19,90/mês via Pix",
    items: ["30 músicas completas por mês", "Sem limite diário e com prioridade na fila", "Clonagem da própria voz", "Capas e metadados para distribuição"],
    highlight: true,
  },
  {
    name: "Sob encomenda",
    price: "a partir de R$ 49,90 via Pix",
    items: ["Jingle para seu comércio ou marca — a partir de R$ 99,90", "Música de homenagem e aniversário — R$ 49,90", "Trilha para Reels, igrejas e eventos", "Entrega com letra e arquivo masterizado"],
    highlight: false,
  },
];

export const CommercialPanel: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const pixKey = "henizacult@gmail.com";
  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };
  return (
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
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5 space-y-2">
      <h3 className="font-bold text-white">App Sonora no seu celular</h3>
      <p className="text-sm text-slate-300">Instale direto pelo site, sem loja e sem custo. Vira ícone na tela inicial e abre em tela cheia.</p>
      <InstallAppButton />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
    <div className="rounded-2xl border border-emerald-400/40 bg-emerald-400/10 p-5 space-y-3">
      <h3 className="font-bold text-white">Pagar via Pix</h3>
      <p className="text-sm text-slate-300">
        Chave Pix (e-mail) da HENIZA Cult. Depois de pagar, envie o comprovante para o mesmo e-mail
        informando o plano ou a encomenda desejada.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <code className="rounded-xl bg-black/40 border border-white/10 px-4 py-2.5 text-emerald-300 font-mono text-sm break-all">
          {pixKey}
        </code>
        <button
          type="button"
          onClick={copyPix}
          className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 font-bold text-black active:scale-95 transition-transform"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Chave copiada" : "Copiar chave Pix"}
        </button>
        <a
          href={`mailto:${pixKey}?subject=${encodeURIComponent("Sonora — plano/encomenda")}`}
          className="rounded-full border border-emerald-400/50 px-5 py-2.5 font-bold text-emerald-300"
        >
          Enviar comprovante
        </a>
      </div>
    </div>
    <SongVaultPanel />
    <div className="rounded-2xl border border-white/10 bg-black/30 p-5 space-y-3">
      <h3 className="font-bold text-white">Encomendar música</h3>
      <p className="text-sm text-slate-300">Jingle, homenagem, aniversário ou trilha: conte a ideia, pague via Pix e receba a música pronta.</p>
      <a
        href={`mailto:${pixKey}?subject=${encodeURIComponent("Sonora — encomenda de música")}&body=${encodeURIComponent("Tipo (jingle/homenagem/trilha):\nPara quem/qual marca:\nEstilo musical:\nTexto que precisa aparecer:\nPrazo:\n")}`}
        className="inline-block rounded-full bg-emerald-400 px-5 py-2.5 font-bold text-black"
      >
        Pedir encomenda por e-mail
      </a>
    </div>
    <p className="text-xs text-slate-500">
      Sonora AI Studio · HENIZA Cult · sonora.heniza.com — letra e melodia devem ser originais; não imite artistas nem use letras protegidas.{" "}
      <a href="/privacidade.html" className="underline">Privacidade</a> · <a href="/termos.html" className="underline">Termos de Uso</a>
    </p>
  </section>
  );
};
