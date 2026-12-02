import { useMemo } from 'react';
import { History, Music2, Pause, Play, Trash2 } from 'lucide-react';
import type { RecentSongEntry } from '../lib/recentHistory';
import { COVER_ARTWORKS, type Song } from '../types/music';
import { EqualizerBars } from './EqualizerBars';

interface RecentlyPlayedSectionProps {
  entries: RecentSongEntry[];
  songs: Song[];
  loadingSongs: boolean;
  currentSongId: string | null;
  isPlaying: boolean;
  onPlaySong: (song: Song) => void;
  onClearHistory: () => void;
}

const DISPLAY_LIMIT = 8;

function formatPlayedAgo(playedAt: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - playedAt) / 1000));
  if (diffSec < 60) return '방금 감상';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전 감상`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전 감상`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}일 전 감상`;
}

export function RecentlyPlayedSection({
  entries,
  songs,
  loadingSongs,
  currentSongId,
  isPlaying,
  onPlaySong,
  onClearHistory,
}: RecentlyPlayedSectionProps) {
  const resolvedItems = useMemo(() => {
    const songById = new Map(songs.map((song) => [song.id, song]));
    const items: { song: Song; playedAt: number }[] = [];

    for (const entry of entries) {
      const liveSong = songById.get(entry.songId);
      if (liveSong) {
        items.push({ song: liveSong, playedAt: entry.playedAt });
      }
      if (items.length >= DISPLAY_LIMIT) break;
    }

    return items;
  }, [entries, songs]);

  return (
    <section id="recently-played" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium">
            <History className="w-4 h-4" />
            <span>이 기기에 자동 저장되는 내 감상 기록</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            최근 감상한 곡
          </h2>
        </div>

        {resolvedItems.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-mono-num">
              최근 {resolvedItems.length}곡
            </span>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/[0.04] border border-white/10 hover:border-rose-400/40 hover:text-rose-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>기록 비우기</span>
            </button>
          </div>
        )}
      </div>

      {loadingSongs && entries.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((skeleton) => (
            <div
              key={skeleton}
              className="h-24 rounded-2xl border border-white/10 bg-[#0E1322] animate-pulse p-4"
            />
          ))}
        </div>
      ) : resolvedItems.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1322] py-10 px-6 text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-full bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
            <History className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-white">아직 감상한 곡이 없습니다</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            상단 차트나 전체 트랙에서 곡을 재생하면 새로고침 후에도 최근 감상한 곡 목록이 유지됩니다.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {resolvedItems.map(({ song, playedAt }) => {
            const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
            const isCurrent = currentSongId === song.id;
            const isThisPlaying = isCurrent && (song.sourceType === 'file' ? isPlaying : true);
            const activeBorder = isCurrent
              ? cover.accent === 'magenta'
                ? 'neon-border-magenta'
                : cover.accent === 'violet'
                ? 'neon-border-violet'
                : 'neon-border-cyan'
              : 'border-white/10 hover:border-white/25';

            return (
              <article
                key={song.id}
                className={`rounded-2xl border bg-[#0E1322] p-4 transition-all duration-200 flex items-center gap-3.5 ${activeBorder}`}
              >
                <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10">
                  <img
                    src={cover.src}
                    alt={`${song.title} 커버`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  {isCurrent && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <EqualizerBars isPlaying={isThisPlaying} accent={cover.accent} />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                    <span className="text-cyan-300 font-medium">{song.className}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{formatPlayedAgo(playedAt)}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-white truncate" title={song.title}>
                    {song.title}
                  </h3>
                  <p className="text-xs text-slate-300 truncate">{song.artistName}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onPlaySong(song)}
                  aria-label={`${song.title} 다시 듣기`}
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isThisPlaying
                      ? 'bg-pink-500 text-white shadow-[0_0_16px_rgba(236,72,153,0.55)]'
                      : 'bg-white/10 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950'
                  }`}
                >
                  {song.sourceType === 'link' ? (
                    isCurrent ? (
                      <Music2 className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )
                  ) : isThisPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" />
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
