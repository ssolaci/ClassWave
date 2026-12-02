import { useMemo } from 'react';
import { Eye, Heart, Lock, Music2, Pause, Play, TrendingUp } from 'lucide-react';
import { COVER_ARTWORKS, getPopularityScore, type Song } from '../types/music';
import { EqualizerBars } from './EqualizerBars';

interface TopTenChartSectionProps {
  songs: Song[];
  loadingSongs: boolean;
  currentSongId: string | null;
  isPlaying: boolean;
  isTeacherMode: boolean;
  studentInfoMap: Record<string, string>;
  onPlaySong: (song: Song) => void;
}

export function TopTenChartSection({
  songs,
  loadingSongs,
  currentSongId,
  isPlaying,
  isTeacherMode,
  studentInfoMap,
  onPlaySong,
}: TopTenChartSectionProps) {
  const topTenSongs = useMemo(() => {
    return [...songs]
      .sort((a, b) => {
        const diff = getPopularityScore(b) - getPopularityScore(a);
        if (diff !== 0) return diff;
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      })
      .slice(0, 10);
  }, [songs]);

  return (
    <section id="top-ten-chart" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium">
            <TrendingUp className="w-4 h-4 text-pink-400" />
            <span>인기도 점수(좋아요×2 + 조회수) 기준 1학년 전체 순위</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            1학년 전체 실시간 TOP 10 차트
          </h2>
        </div>

        {topTenSongs.length > 0 && (
          <span className="text-xs text-slate-400 font-mono-num">
            1위 ~ {topTenSongs.length}위 실시간 반영
          </span>
        )}
      </div>

      {loadingSongs ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1322] p-4 space-y-3">
          {[0, 1, 2, 3, 4].map((skeleton) => (
            <div key={skeleton} className="h-14 rounded-xl bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : topTenSongs.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1322] py-10 px-6 text-center space-y-2">
          <h3 className="text-sm font-semibold text-white">아직 차트에 등록된 곡이 없습니다</h3>
          <p className="text-xs text-slate-400">
            첫 번째 곡을 등록하면 1학년 전체 실시간 TOP 10 순위가 집계됩니다.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#0E1322] divide-y divide-white/10 overflow-hidden">
          {topTenSongs.map((song, index) => {
            const rank = index + 1;
            const score = getPopularityScore(song);
            const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
            const isActive = currentSongId === song.id;
            const isThisPlaying = isActive && (song.sourceType === 'file' ? isPlaying : true);
            const studentInfo = studentInfoMap[song.id];

            const rankColor =
              rank === 1
                ? 'text-amber-300'
                : rank === 2
                ? 'text-pink-300'
                : rank === 3
                ? 'text-violet-300'
                : 'text-slate-400';

            return (
              <div
                key={song.id}
                className={`px-4 py-3.5 sm:px-6 flex items-center justify-between gap-4 transition-colors ${
                  isActive ? 'bg-cyan-500/10' : 'hover:bg-white/[0.025]'
                }`}
              >
                {/* Left: Rank + Cover + Metadata */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <span
                    className={`w-8 sm:w-10 text-sm sm:text-base font-bold font-mono-num text-center shrink-0 ${rankColor}`}
                  >
                    {rank}위
                  </span>

                  <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10">
                    <img
                      src={cover.src}
                      alt={`${song.title} 커버`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    {isActive && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <EqualizerBars isPlaying={isThisPlaying} accent={cover.accent} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                      {song.title}
                    </h3>
                    <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-400">
                      <span className="text-slate-200 font-medium truncate">{song.artistName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-300">{song.className}</span>
                      <span aria-hidden="true">·</span>
                      <span>{song.genre}</span>
                      {isTeacherMode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-pink-300 font-medium">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>{studentInfo ?? '학번/이름 암호화됨'}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Stats + Direct Play Button */}
                <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                  <div className="hidden md:flex items-center gap-4 text-xs text-slate-400 font-mono-num">
                    <span className="inline-flex items-center gap-1 text-pink-300">
                      <Heart className="w-3.5 h-3.5 fill-pink-400/30" />
                      <span>{song.likes}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>{song.views}</span>
                    </span>
                    <span className="w-16 text-right text-cyan-300 font-semibold">
                      {score}점
                    </span>
                  </div>

                  <span className="md:hidden text-xs font-mono-num text-cyan-300 font-semibold">
                    {score}점
                  </span>

                  <button
                    type="button"
                    onClick={() => onPlaySong(song)}
                    aria-label={`${rank}위 ${song.title} 재생하기`}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      isThisPlaying
                        ? 'bg-pink-500 text-white shadow-[0_0_16px_rgba(236,72,153,0.55)]'
                        : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                    }`}
                  >
                    {song.sourceType === 'link' ? (
                      isActive ? (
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
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
