import type { Song } from '../types/music';

export const RECENT_SONGS_STORAGE_KEY = 'classwave_recent_songs_v1';
export const MAX_RECENT_SONGS = 12;

export interface RecentSongEntry {
  songId: string;
  playedAt: number;
  title: string;
  artistName: string;
  className: string;
  genre: string;
  coverIndex: number;
}

export function readRecentSongs(): RecentSongEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_SONGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is RecentSongEntry =>
          Boolean(item) &&
          typeof item.songId === 'string' &&
          item.songId.trim().length > 0 &&
          typeof item.playedAt === 'number' &&
          Number.isFinite(item.playedAt)
      )
      .sort((a, b) => b.playedAt - a.playedAt)
      .slice(0, MAX_RECENT_SONGS);
  } catch {
    return [];
  }
}

export function saveRecentSongs(entries: RecentSongEntry[]): void {
  try {
    localStorage.setItem(RECENT_SONGS_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_RECENT_SONGS)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function pushRecentSong(prev: RecentSongEntry[], song: Song): RecentSongEntry[] {
  const nextEntry: RecentSongEntry = {
    songId: song.id,
    playedAt: Date.now(),
    title: song.title,
    artistName: song.artistName,
    className: song.className,
    genre: song.genre,
    coverIndex: song.coverIndex,
  };

  const next = [nextEntry, ...prev.filter((item) => item.songId !== song.id)].slice(
    0,
    MAX_RECENT_SONGS
  );
  saveRecentSongs(next);
  return next;
}

export function clearRecentSongs(): void {
  try {
    localStorage.removeItem(RECENT_SONGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
