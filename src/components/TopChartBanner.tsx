import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Heart,
  Lock,
  Music2,
  Pause,
  Play,
  Trophy,
} from 'lucide-react';
import {
  CLASS_OPTIONS,
  COVER_ARTWORKS,
  getPopularityScore,
  type Song,
} from '../types/music';
import { EqualizerBars } from './EqualizerBars';

interface TopChartBannerProps {
  songs: Song[];
  currentSongId: string | null;
  isPlaying: boolean;
  isTeacherMode: boolean;
  studentInfoMap: Record<string, string>;
  onPlaySong: (song: Song) => void;
}

type ChartSheetTab = 'grade' | 'class';

function sortSongsByPopularity(list: Song[]): Song[] {
  return [...list].sort((a, b) => {
    const diff = getPopularityScore(b) - getPopularityScore(a);
    if (diff !== 0) return diff;
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  });
}

export function TopChartBanner({
  songs,
  currentSongId,
  isPlaying,
  isTeacherMode,
  studentInfoMap,
  onPlaySong,
}: TopChartBannerProps) {
  const [activeSheet, setActiveSheet] = useState<ChartSheetTab>('grade');
  const [selectedClassSheet, setSelectedClassSheet] = useState<string>('전체 반');
  const [copiedAwards, setCopiedAwards] = useState(false);

  const gradeTopThree = useMemo(() => sortSongsByPopularity(songs).slice(0, 3), [songs]);

  const classTopMap = useMemo(() => {
    const result: Record<string, Song[]> = {};
    for (const cls of CLASS_OPTIONS) {
      const classSongs = songs.filter((s) => s.className === cls);
      result[cls] = sortSongsByPopularity(classSongs).slice(0, 3);
    }
    return result;
  }, [songs]);

  if (songs.length === 0) {
    return null;
  }

  const classesToDisplay =
    selectedClassSheet === '전체 반'
      ? [...CLASS_OPTIONS]
      : CLASS_OPTIONS.filter((c) => c === selectedClassSheet);

  async function handleCopyAwardList() {
    const lines: string[] = [];
    lines.push('=== 1학년 전체 TOP 3 시상 명단 ===');
    gradeTopThree.forEach((song, idx) => {
      const student = studentInfoMap[song.id] ?? '(미확인)';
      lines.push(
        `${idx + 1}위 | ${song.className} | ${student} (닉네임: ${song.artistName}) | ${song.title} | 점수 ${getPopularityScore(song)}`
      );
    });
    lines.push('');
    lines.push('=== 학급별 TOP 3 시상 명단 ===');
    for (const cls of CLASS_OPTIONS) {
      lines.push(`[${cls}]`);
      const list = classTopMap[cls] ?? [];
      if (list.length === 0) {
        lines.push('  등록된 곡 없음');
      } else {
        list.forEach((song, idx) => {
          const student = studentInfoMap[song.id] ?? '(미확인)';
          lines.push(
            `  ${idx + 1}위 | ${student} (닉네임: ${song.artistName}) | ${song.title} | 점수 ${getPopularityScore(song)}`
          );
        });
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedAwards(true);
      setTimeout(() => setCopiedAwards(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section id="top-chart" className="space-y-5">
      {/* Header + 2 Sheet Switcher Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium">
            <Crown className="w-4 h-4 text-amber-300" />
            <span>인기도 점수(좋아요×2 + 조회수) 실시간 집계</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            실시간 TOP 3 차트
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sheet Switcher */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-[#0E1322] border border-white/10"
            role="tablist"
            aria-label="TOP 3 차트 시트 선택"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSheet === 'grade'}
              onClick={() => setActiveSheet('grade')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSheet === 'grade'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>1학년 전체 TOP 3</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSheet === 'class'}
              onClick={() => setActiveSheet('class')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeSheet === 'class'
                  ? 'bg-pink-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>학급별 TOP 3 시트</span>
            </button>
          </div>

          {isTeacherMode && (
            <button
              type="button"
              onClick={handleCopyAwardList}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-pink-400/40 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedAwards ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>시상 명단 복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>시상 명단 복사</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Sheet 1: 1학년 전체 TOP 3 */}
      {activeSheet === 'grade' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {gradeTopThree.map((song, index) => {
            const rank = index + 1;
            const isActive = currentSongId === song.id;
            const isThisPlaying = isActive && (song.sourceType === 'file' ? isPlaying : true);
            const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
            const score = getPopularityScore(song);
            const studentInfo = studentInfoMap[song.id];

            const borderStyle = isActive
              ? 'neon-border-cyan bg-[#11182C]'
              : rank === 1
              ? 'border-cyan-400/45 bg-[#101628] shadow-[0_0_26px_-8px_rgba(34,211,238,0.28)]'
              : rank === 2
              ? 'border-pink-400/35 bg-[#101628]'
              : 'border-violet-400/35 bg-[#101628]';

            const rankAccent =
              rank === 1
                ? 'text-amber-300'
                : rank === 2
                ? 'text-pink-300'
                : 'text-violet-300';

            return (
              <article
                key={song.id}
                className={`group relative rounded-2xl border p-4 transition-all duration-200 flex items-center gap-4 ${borderStyle}`}
              >
                <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10">
                  <img
                    src={cover.src}
                    alt={`${song.title} 커버`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end justify-between p-1.5">
                    <span className={`text-xs font-bold font-mono-num ${rankAccent}`}>
                      {rank === 1 ? '👑 1위' : `${rank}위`}
                    </span>
                    {isActive && <EqualizerBars isPlaying={isThisPlaying} accent={cover.accent} />}
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 truncate">
                    <span className="text-cyan-300 font-medium">{song.className}</span>
                    <span aria-hidden="true">·</span>
                    <span>{song.genre}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white truncate">{song.title}</h3>
                  <p className="text-xs text-slate-300 truncate">{song.artistName}</p>
                  {isTeacherMode && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-pink-300 truncate">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>{studentInfo ?? '학번/이름 암호화됨'}</span>
                    </p>
                  )}
                  <div className="pt-1 flex items-center gap-3 text-xs text-slate-400 font-mono-num">
                    <span className="inline-flex items-center gap-1 text-pink-300">
                      <Heart className="w-3.5 h-3.5 fill-pink-400/30" />
                      {song.likes}
                    </span>
                    <span>조회 {song.views}</span>
                    <span className="text-cyan-300 font-medium">점수 {score}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlaySong(song)}
                  aria-label={`${song.title} 재생하기`}
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isThisPlaying
                      ? 'bg-pink-500 text-white shadow-[0_0_16px_rgba(236,72,153,0.6)]'
                      : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.4)]'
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
              </article>
            );
          })}
        </div>
      ) : (
        /* Sheet 2: 학급별 TOP 3 시트 */
        <div className="space-y-4">
          {/* Class selector inside Class Top 3 Sheet */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['전체 반', ...CLASS_OPTIONS].map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedClassSheet(cls)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedClassSheet === cls
                    ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                    : 'bg-[#0E1322] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          {/* Structured Class TOP 3 Award Table/Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {classesToDisplay.map((cls) => {
              const topList = classTopMap[cls] ?? [];
              return (
                <div
                  key={cls}
                  className="rounded-2xl border border-white/10 bg-[#0E1322] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-300" />
                      <span>{cls} TOP 3</span>
                    </h3>
                    <span className="text-xs text-slate-400 font-mono-num">
                      출품 {songs.filter((s) => s.className === cls).length}곡
                    </span>
                  </div>

                  {topList.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      아직 {cls}에 등록된 곡이 없습니다.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {topList.map((song, idx) => {
                        const rank = idx + 1;
                        const score = getPopularityScore(song);
                        const studentInfo = studentInfoMap[song.id];
                        const isActive = currentSongId === song.id;

                        return (
                          <div
                            key={song.id}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className={`w-8 text-xs font-bold font-mono-num shrink-0 ${
                                  rank === 1
                                    ? 'text-amber-300'
                                    : rank === 2
                                    ? 'text-pink-300'
                                    : 'text-violet-300'
                                }`}
                              >
                                {rank === 1 ? '👑 1위' : `${rank}위`}
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-white truncate">
                                    {song.title}
                                  </span>
                                  {isActive && <EqualizerBars isPlaying={true} accent="cyan" />}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  <span>{song.artistName}</span>
                                  <span aria-hidden="true" className="mx-1.5">
                                    ·
                                  </span>
                                  <span>{song.genre}</span>
                                  {isTeacherMode && (
                                    <>
                                      <span aria-hidden="true" className="mx-1.5">
                                        ·
                                      </span>
                                      <span className="text-pink-300 font-medium">
                                        {studentInfo ?? '비밀번호로 확인'}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs font-mono-num text-cyan-300">
                                {score}점
                              </span>
                              <button
                                type="button"
                                onClick={() => onPlaySong(song)}
                                aria-label={`${song.title} 듣기`}
                                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-pink-500 text-white'
                                    : 'bg-white/5 hover:bg-cyan-400 hover:text-slate-950 text-cyan-300'
                                }`}
                              >
                                {isActive ? (
                                  <Music2 className="w-3.5 h-3.5" />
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
        </div>
      )}
    </section>
  );
}
