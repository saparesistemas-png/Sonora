import React, { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";

export const InstallAppButton: React.FC = () => {
  const [deferred, setDeferred] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed) return null;

  if (deferred) {
    return (
      <button
        type="button"
        onClick={async () => {
          deferred.prompt();
          await deferred.userChoice;
          setDeferred(null);
        }}
        className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 font-bold text-black active:scale-95 transition-transform"
      >
        <Download size={18} /> Instalar o app Sonora
      </button>
    );
  }

  return (
    <p className="flex items-center gap-2 text-sm text-slate-300">
      <Share size={16} className="shrink-0 text-emerald-400" />
      {isIos
        ? "No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início” para instalar o Sonora."
        : "Para instalar: abra o menu do navegador (⋮) e toque em “Instalar app” ou “Adicionar à tela inicial”."}
    </p>
  );
};
