import { useMemo, useState } from 'react';
import { Heart, Lock, Music2, Pause, Play, Trophy } from 'lucide-react';
import {
  CLASS_OPTIONS,
  COVER_ARTWORKS,
  getPopularityScore,
  type Song,
} from '../types/music';
import { EqualizerBars } from './EqualizerBars';

interface ClassTopThreeSectionProps {
  songs: Song[];
  loadingSongs: boolean;
  currentSongId: string | null;
  isPlaying: boolean;
  isTeacherMode: boolean;
  studentInfoMap: Record<string, string>;
  onPlaySong: (song: Song) => void;
}

function sortByPopularity(list: Song[]): Song[] {
  return [...list].sort((a, b) => {
    const diff = getPopularityScore(b) - getPopularityScore(a);
    if (diff !== 0) return diff;
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });
}

export function ClassTopThreeSection({
  songs,
  loadingSongs,
  currentSongId,
  isPlaying,
  isTeacherMode,
  studentInfoMap,
  onPlaySong,
}: ClassTopThreeSectionProps) {
  const [selectedClassTab, setSelectedClassTab] = useState<string>('전체 반');

  const classTopMap = useMemo(() => {
    const map: Record<string, { total: number; topThree: Song[] }> = {};
    for (const cls of CLASS_OPTIONS) {
      const classSongs = songs.filter((s) => s.className === cls);
      map[cls] = {
        total: classSongs.length,
        topThree: sortByPopularity(classSongs).slice(0, 3),
      };
    }
    return map;
  }, [songs]);

  const classesToShow =
    selectedClassTab === '전체 반'
      ? [...CLASS_OPTIONS]
      : CLASS_OPTIONS.filter((cls) => cls === selectedClassTab);

  return (
    <section id="class-top-three" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium">
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>인기도 점수(좋아요×2 + 조회수) 기준 반별 순위</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            학급별 인기 TOP 3
          </h2>
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="학급별 인기 TOP 3 반 선택"
        >
          {['전체 반', ...CLASS_OPTIONS].map((cls) => (
            <button
              key={cls}
              type="button"
              role="tab"
              aria-selected={selectedClassTab === cls}
              onClick={() => setSelectedClassTab(cls)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedClassTab === cls
                  ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-semibold'
                  : 'bg-[#0E1322] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {loadingSongs ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="h-56 rounded-2xl border border-white/10 bg-[#0E1322] animate-pulse p-5"
            />
          ))}
        </div>
      ) : (
        <div
          className={`grid gap-5 ${
            classesToShow.length === 1
              ? 'grid-cols-1 max-w-2xl'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {classesToShow.map((cls) => {
            const { total, topThree } = classTopMap[cls] ?? { total: 0, topThree: [] };

            return (
              <div
                key={cls}
                className="rounded-2xl border border-white/10 bg-[#0E1322] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{cls} TOP 3</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-mono-num">
                    출품 {total}곡
                  </span>
                </div>

                {topThree.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    아직 {cls}에 등록된 곡이 없습니다.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10 flex-1">
                    {topThree.map((song, idx) => {
                      const rank = idx + 1;
                      const score = getPopularityScore(song);
                      const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
                      const isActive = currentSongId === song.id;
                      const isThisPlaying =
                        isActive && (song.sourceType === 'file' ? isPlaying : true);
                      const studentInfo = studentInfoMap[song.id];

                      const rankColor =
                        rank === 1
                          ? 'text-amber-300'
                          : rank === 2
                          ? 'text-pink-300'
                          : 'text-violet-300';

                      return (
                        <div
                          key={song.id}
                          className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className={`w-7 text-xs font-bold font-mono-num shrink-0 ${rankColor}`}
                            >
                              {rank === 1 ? '👑 1위' : `${rank}위`}
                            </span>

                            <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10">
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
                                  <EqualizerBars
                                    isPlaying={isThisPlaying}
                                    accent={cover.accent}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h4
                                className="text-sm font-semibold text-white truncate"
                                title={song.title}
                              >
                                {song.title}
                              </h4>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                                <span className="text-slate-300 truncate">{song.artistName}</span>
                                <span aria-hidden="true">·</span>
                                <span>{song.genre}</span>
                              </div>
                              {isTeacherMode && (
                                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-pink-300 truncate">
                                  <Lock className="w-2.5 h-2.5 shrink-0" />
                                  <span>{studentInfo ?? '학번/이름 암호화됨'}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right font-mono-num">
                              <div className="text-xs font-semibold text-cyan-300">
                                {score}점
                              </div>
                              <div className="inline-flex items-center gap-1 text-[11px] text-pink-300">
                                <Heart className="w-2.5 h-2.5 fill-pink-400/30" />
                                <span>{song.likes}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onPlaySong(song)}
                              aria-label={`${cls} ${rank}위 ${song.title} 재생`}
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                isThisPlaying
                                  ? 'bg-pink-500 text-white shadow-[0_0_14px_rgba(236,72,153,0.55)]'
                                  : 'bg-white/10 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950'
                              }`}
                            >
                              {song.sourceType === 'link' ? (
                                isActive ? (
                                  <Music2 className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 ml-0.5" />
                                )
                              ) : isThisPlaying ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5 ml-0.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
