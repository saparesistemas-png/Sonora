import React from "react";
import { 
  Radio, 
  FolderLock, 
  Play, 
  Trash2, 
  Calendar, 
  Music, 
  Download, 
  Sparkles,
  Lock,
  Plus
} from "lucide-react";
import { SongComposition } from "../types";

interface ProjectVaultProps {
  savedSongs: SongComposition[];
  currentSongId: string | null;
  onLoadSong: (song: SongComposition) => void;
  onDeleteSong: (id: string) => void;
  onNewProject: () => void;
}

export const ProjectVault: React.FC<ProjectVaultProps> = ({
  savedSongs,
  currentSongId,
  onLoadSong,
  onDeleteSong,
  onNewProject,
}) => {
  return (
    <div id="project_vault_container" className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-emerald-400" />
            Cofre de Projetos Exclusivos
          </h2>
          <p className="text-xs text-slate-400">
            Seu catálogo particular de músicas compostas, arranjadas e salvas com segurança.
          </p>
        </div>

        <button
          onClick={onNewProject}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>Compor Novo Projeto</span>
        </button>
      </div>

      {/* Projects List */}
      {savedSongs.length === 0 ? (
        <div className="text-center py-12 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col items-center gap-3">
          <Radio className="w-8 h-8 text-slate-600" />
          <span className="text-sm font-semibold text-slate-300">Nenhum projeto gravado no cofre ainda.</span>
          <p className="text-xs text-slate-500 max-w-sm">
            Use a aba "Arranjo" ou o gerador de texto para compor sua primeira música exclusiva.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedSongs.map((item) => {
            const isLoaded = item.id === currentSongId;

            return (
              <div
                key={item.id}
                className={`bg-slate-950 rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isLoaded
                    ? "border-emerald-500/80 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/40"
                    : "border-slate-800 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 font-mono">
                      {item.genre}
                    </span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                  <p className="text-xs text-slate-400 truncate">{item.artist}</p>

                  <div className="flex items-center gap-2 mt-2 text-[11px] font-mono text-slate-400">
                    <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {item.bpm} BPM
                    </span>
                    <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      Tom {item.key}
                    </span>
                    <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {item.sections?.length || 0} Seções
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-900">
                  <button
                    onClick={() => onLoadSong(item)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      isLoaded
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-slate-900 hover:bg-slate-800 text-white border border-slate-800"
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{isLoaded ? "Carregado na DAW" : "Abrir Projeto"}</span>
                  </button>

                  <button
                    onClick={() => onDeleteSong(item.id)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-700/50 transition-all"
                    title="Excluir do cofre"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
