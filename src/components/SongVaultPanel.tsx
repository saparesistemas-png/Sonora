import React, { useEffect, useState } from "react";
import { Download, Trash2, Vault } from "lucide-react";
import { deleteVaultSong, listVaultSongs, vaultSongUrl, type VaultSong } from "../services/songVault";

export const SongVaultPanel: React.FC = () => {
  const [songs, setSongs] = useState<VaultSong[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const refresh = async () => {
    try {
      const list = await listVaultSongs();
      setSongs(list);
      setUrls(Object.fromEntries(list.map((s) => [s.id, vaultSongUrl(s)])));
    } catch {}
  };

  useEffect(() => {
    refresh();
    const onSaved = () => refresh();
    window.addEventListener("sonora-song-saved", onSaved);
    return () => window.removeEventListener("sonora-song-saved", onSaved);
  }, []);

  if (!songs.length) return null;

  return (
    <section className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        <Vault className="text-emerald-400" /> Meu cofre de músicas
      </h2>
      <p className="text-sm text-slate-400">Suas músicas geradas ficam salvas neste navegador, sem custo.</p>
      <div className="space-y-4">
        {songs.map((song) => (
          <article key={song.id} className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <strong className="text-white">{song.title}</strong>
              <span className="text-xs text-slate-500">{new Date(song.createdAt).toLocaleString("pt-BR")}</span>
              <a href={urls[song.id]} download={song.title} className="ml-auto flex items-center gap-1 text-sm font-semibold text-emerald-300">
                <Download size={15} /> Baixar
              </a>
              <button
                type="button"
                onClick={async () => { await deleteVaultSong(song.id); refresh(); }}
                className="flex items-center gap-1 text-sm text-red-300"
              >
                <Trash2 size={15} /> Excluir
              </button>
            </div>
            {song.prompt && <p className="text-sm text-slate-400">{song.prompt}</p>}
            <audio controls src={urls[song.id]} className="w-full" />
          </article>
        ))}
      </div>
    </section>
  );
};
