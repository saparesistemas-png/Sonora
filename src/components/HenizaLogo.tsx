import React from "react";
import henizaImage from "../assets/images/heniza_corp_logo_1787951247845.jpg";

interface HenizaLogoProps {
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  showSlogan?: boolean;
  showWordmark?: boolean;
  variant?: "vector" | "graphic" | "compact";
  className?: string;
}

export const HenizaLogo: React.FC<HenizaLogoProps> = ({
  size = "md",
  showSlogan = false,
  showWordmark = true,
  variant = "vector",
  className = "",
}) => {
  const sizeMap = {
    sm: { icon: 28, text: "text-sm", slogan: "text-[7px]", gap: "gap-2" },
    md: { icon: 38, text: "text-lg", slogan: "text-[8.5px]", gap: "gap-2.5" },
    lg: { icon: 54, text: "text-2xl", slogan: "text-[10px]", gap: "gap-3" },
    xl: { icon: 72, text: "text-3xl", slogan: "text-xs", gap: "gap-4" },
    hero: { icon: 110, text: "text-5xl", slogan: "text-sm", gap: "gap-5" },
  };

  const currentSize = sizeMap[size];

  if (variant === "graphic") {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className="relative rounded-2xl overflow-hidden border border-emerald-500/30 shadow-[0_0_25px_rgba(16,185,129,0.25)] bg-black">
          <img
            src={henizaImage}
            alt="Heniza Corp Logo"
            className="w-full h-auto max-w-[280px] object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center ${currentSize.gap} ${className}`}>
      {/* Cybernetic Geometric 'H' Emblem */}
      <div 
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: currentSize.icon, height: currentSize.icon }}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full filter drop-shadow-[0_0_12px_rgba(34,197,94,0.6)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Gradients */}
            <linearGradient id="henizaGreenGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>

            <linearGradient id="henizaSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="35%" stopColor="#cbd5e1" />
              <stop offset="70%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            <linearGradient id="henizaNeonCyan" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#00ff88" />
            </linearGradient>

            <filter id="circuitGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="glow" />
              <feComposite in="SourceGraphic" in2="glow" operator="over" />
            </filter>
          </defs>

          {/* Background Circuit Traces */}
          <g opacity="0.85" filter="url(#circuitGlow)">
            {/* Left Circuit Lines */}
            <path d="M5 60 H28 L35 48" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
            <circle cx="5" cy="60" r="2.2" fill="#4ade80" />
            <path d="M12 40 H26 L34 32" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <circle cx="12" cy="40" r="1.8" fill="#4ade80" />
            <path d="M8 80 H24 L34 88" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <circle cx="8" cy="80" r="1.8" fill="#4ade80" />

            {/* Right Circuit Lines */}
            <path d="M115 60 H92 L85 48" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
            <circle cx="115" cy="60" r="2.2" fill="#4ade80" />
            <path d="M108 40 H94 L86 32" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <circle cx="108" cy="40" r="1.8" fill="#4ade80" />
            <path d="M112 80 H96 L86 88" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
            <circle cx="112" cy="80" r="1.8" fill="#4ade80" />
          </g>

          {/* Left Wing of 'H' (Neon Emerald Cybernetic) */}
          <path
            d="M36 24 L48 16 V68 L36 78 Z"
            fill="url(#henizaGreenGlow)"
            stroke="#4ade80"
            strokeWidth="1.2"
          />
          {/* Neon Circuitry inside Left Wing */}
          <path d="M42 26 V62" stroke="#00ff88" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="42" cy="30" r="1.5" fill="#ffffff" />
          <circle cx="42" cy="54" r="1.5" fill="#ffffff" />

          {/* Right Wing of 'H' (Brushed Metallic Titanium) */}
          <path
            d="M84 96 L72 104 V52 L84 42 Z"
            fill="url(#henizaSilverGrad)"
            stroke="#cbd5e1"
            strokeWidth="1.2"
          />
          {/* Cybernetic Inset on Right Wing */}
          <path d="M78 94 V58" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="78" cy="90" r="1.5" fill="#22c55e" />
          <circle cx="78" cy="66" r="1.5" fill="#22c55e" />

          {/* Central Diagonal Connector Bridge */}
          <path
            d="M36 78 L60 52 L72 52 L84 42 L60 68 L48 68 Z"
            fill="url(#henizaSilverGrad)"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <path
            d="M48 68 L60 52 L72 52 L60 68 Z"
            fill="url(#henizaGreenGlow)"
            opacity="0.9"
          />

          {/* Glowing Center Power Core Node */}
          <circle cx="60" cy="60" r="8" fill="#030706" stroke="#22c55e" strokeWidth="2.5" />
          <circle cx="60" cy="60" r="4.5" fill="#00ff88" filter="url(#circuitGlow)" />
          <circle cx="60" cy="60" r="2" fill="#ffffff" />

          {/* Accent Node Cross Traces */}
          <line x1="60" y1="46" x2="60" y2="52" stroke="#22c55e" strokeWidth="1.5" />
          <line x1="60" y1="68" x2="60" y2="74" stroke="#22c55e" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Typography: HENIZA & Slogan */}
      {showWordmark && (
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1">
            {/* Custom Styled HENIZA Wordmark */}
            <div className={`font-black tracking-[0.2em] uppercase font-mono flex items-center ${currentSize.text}`}>
              {/* H */}
              <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                H
              </span>
              
              {/* E (Formed by 3 horizontal cyber green neon bars) */}
              <span className="inline-flex flex-col justify-center gap-[3px] mx-1 h-[0.75em] w-[0.65em]">
                <span className="w-full h-[2.5px] bg-gradient-to-r from-emerald-400 to-green-500 rounded-full shadow-[0_0_6px_rgba(34,197,94,0.9)]" />
                <span className="w-[75%] h-[2.5px] bg-gradient-to-r from-emerald-400 to-green-500 rounded-full shadow-[0_0_6px_rgba(34,197,94,0.9)]" />
                <span className="w-full h-[2.5px] bg-gradient-to-r from-emerald-400 to-green-500 rounded-full shadow-[0_0_6px_rgba(34,197,94,0.9)]" />
              </span>

              {/* N */}
              <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                N
              </span>

              {/* I */}
              <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                I
              </span>

              {/* Z */}
              <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Z
              </span>

              {/* A (Futuristic angular with neon green bar) */}
              <span className="relative inline-block bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                A
                <span className="absolute bottom-[2px] left-[20%] right-[20%] h-[2px] bg-emerald-400 shadow-[0_0_6px_rgba(34,197,94,0.9)] rounded-full" />
              </span>
            </div>

            {/* CORP Pill Tag */}
            <span className="ml-1 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-500/50 tracking-wider shadow-[0_0_8px_rgba(16,185,129,0.3)]">
              CORP
            </span>
          </div>

          {/* Slogan */}
          {showSlogan && (
            <div className={`flex items-center gap-1.5 font-mono tracking-widest text-slate-400 uppercase font-semibold mt-0.5 ${currentSize.slogan}`}>
              <span>TECNOLOGIA QUE <strong className="text-emerald-400 font-bold">CONECTA</strong>.</span>
              <span className="text-emerald-500/60">•</span>
              <span>SOLUÇÕES QUE <strong className="text-emerald-400 font-bold">TRANSFORMAM</strong>.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
