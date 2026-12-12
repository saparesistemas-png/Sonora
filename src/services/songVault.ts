export interface VaultSong {
  id: string;
  title: string;
  prompt: string;
  lyrics: string;
  mimeType: string;
  audioBase64: string;
  createdAt: string;
}

const DB_NAME = "sonora-vault";
const STORE = "songs";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultSong(song: Omit<VaultSong, "id" | "createdAt">): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({
      ...song,
      id: `song_${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function listVaultSongs(): Promise<VaultSong[]> {
  const db = await openDb();
  const songs = await new Promise<VaultSong[]>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return songs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteVaultSong(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function vaultSongUrl(song: VaultSong): string {
  const bytes = Uint8Array.from(atob(song.audioBase64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: song.mimeType || "audio/wav" }));
}
