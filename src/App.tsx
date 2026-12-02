import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Music,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { ClassTopThreeSection } from './components/ClassTopThreeSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { MiniPlayer } from './components/MiniPlayer';
import { RecentlyPlayedSection } from './components/RecentlyPlayedSection';
import { SongUploadModal } from './components/SongUploadModal';
import { TopBar } from './components/TopBar';
import { TopChartBanner } from './components/TopChartBanner';
import { TopTenChartSection } from './components/TopTenChartSection';
import { TrackCard } from './components/TrackCard';
import { isFirebaseConfigured, testFirestoreConnection } from './firebase';
import {
  clearRecentSongs,
  pushRecentSong,
  readRecentSongs,
  type RecentSongEntry,
} from './lib/recentHistory';
import { getSunoEmbedUrl } from './lib/suno';
import {
  deleteSongAsTeacher,
  fetchDecryptedStudentInfoMap,
  incrementReaction,
  incrementView,
  resolveSongAudioUrl,
  subscribeSongs,
  toggleLike,
} from './services/musicService';
import {
  CLASS_OPTIONS,
  GENRES,
  getPopularityScore,
  type ReactionKey,
  type Song,
  type SortOption,
} from './types/music';

const LIKED_STORAGE_KEY = 'classwave_liked_songs_v1';
const MY_SONGS_STORAGE_KEY = 'classwave_my_songs_v1';
const VIEWED_STORAGE_KEY = 'classwave_viewed_songs_v1';

function readIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveIdSet(key: string, ids: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

function MusicStudioApp() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(true);
  const [connectionWarning, setConnectionWarning] = useState<string | null>(
    isFirebaseConfigured
      ? null
      : 'Firebase Firestore 설정값이 아직 연결되지 않았습니다. 아래 안내에 따라 연결해 주세요.'
  );
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null);

  // Filters & sorting
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedClass, setSelectedClass] = useState<string>('전체');
  const [selectedGenre, setSelectedGenre] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Teacher Admin state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [isTeacherMode, setIsTeacherMode] = useState(false);
  const [teacherPasscode, setTeacherPasscode] = useState<string | null>(null);
  const [teacherPrivateKey, setTeacherPrivateKey] = useState<CryptoKey | null>(null);
  const [studentInfoMap, setStudentInfoMap] = useState<Record<string, string>>({});

  // User likes, own uploaded songs & recently played history
  const [likedIds, setLikedIds] = useState<Set<string>>(() => readIdSet(LIKED_STORAGE_KEY));
  const [mySongIds, setMySongIds] = useState<Set<string>>(() => readIdSet(MY_SONGS_STORAGE_KEY));
  const [recentEntries, setRecentEntries] = useState<RecentSongEntry[]>(() => readRecentSongs());

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const viewedIdsRef = useRef<Set<string>>(readIdSet(VIEWED_STORAGE_KEY));

  // Startup connection validation & real-time Firestore subscription
  useEffect(() => {
    let active = true;

    testFirestoreConnection().then((res) => {
      if (!active) return;
      if (!res.ok && res.offline) {
        setConnectionWarning(
          'Firestore 서버에 연결할 수 없습니다. Firebase 설정값 또는 네트워크 상태를 확인해 주세요.'
        );
      }
    });

    const unsubscribe = subscribeSongs(
      (items) => {
        if (!active) return;
        setSongs(items);
        setLoadingSongs(false);
      },
      (err) => {
        if (!active) return;
        setLoadingSongs(false);
        setConnectionWarning(`실시간 데이터 동기화 오류: ${err.message}`);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Audio element lifecycle
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handleEnded = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setIsLoadingAudio(false);
      setAudioError('오디오 재생에 실패했습니다.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Decrypt student ID/name when Teacher Mode private key is unlocked
  useEffect(() => {
    let active = true;
    if (!teacherPrivateKey || songs.length === 0) {
      setStudentInfoMap({});
      return () => {
        active = false;
      };
    }

    fetchDecryptedStudentInfoMap(
      songs.map((s) => s.id),
      teacherPrivateKey
    ).then((map) => {
      if (active) {
        setStudentInfoMap(map);
      }
    });

    return () => {
      active = false;
    };
  }, [teacherPrivateKey, songs]);

  // Class filters: always show 1학년 1반~5반
  const classFilters = useMemo(() => {
    const extra = Array.from(new Set(songs.map((s) => s.className))).filter(
      (c) => !CLASS_OPTIONS.includes(c as (typeof CLASS_OPTIONS)[number])
    );
    return ['전체', ...CLASS_OPTIONS, ...extra];
  }, [songs]);

  const classScopedSongs = useMemo(
    () =>
      selectedClass === '전체'
        ? songs
        : songs.filter((song) => song.className === selectedClass),
    [songs, selectedClass]
  );

  const genreFilters = useMemo(() => ['전체', ...GENRES], []);

  // Filtered and sorted feed
  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = classScopedSongs.filter((song) => {
      if (selectedGenre !== '전체' && song.genre !== selectedGenre) {
        return false;
      }
      if (q) {
        const hay = `${song.title} ${song.artistName} ${song.genre} ${song.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'popular') {
      list.sort((a, b) => {
        if (b.likes !== a.likes) return b.likes - a.likes;
        return getPopularityScore(b) - getPopularityScore(a);
      });
    } else if (sortBy === 'views') {
      list.sort((a, b) => b.views - a.views);
    } else {
      list.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return bTime - aTime;
      });
    }

    return list;
  }, [classScopedSongs, selectedGenre, searchQuery, sortBy]);

  async function handlePlaySong(song: Song) {
    setAudioError(null);
    const audio = audioRef.current;

    // Toggle if same uploaded file track
    if (currentSong?.id === song.id && song.sourceType === 'file' && audio) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        try {
          await audio.play();
          setIsPlaying(true);
          setRecentEntries((prev) => pushRecentSong(prev, song));
        } catch {
          setAudioError('브라우저 재생 권한을 확인해 주세요.');
        }
      }
      return;
    }

    // Record in persistent recent listening history
    setRecentEntries((prev) => pushRecentSong(prev, song));

    // Increment view once per browser, and never for songs registered from this browser
    if (!mySongIds.has(song.id) && !viewedIdsRef.current.has(song.id)) {
      viewedIdsRef.current.add(song.id);
      saveIdSet(VIEWED_STORAGE_KEY, viewedIdsRef.current);
      incrementView(song.id).catch((err) => console.error(err));
    }

    setCurrentSong(song);
    setCurrentTime(0);
    setDuration(0);

    if (song.sourceType === 'link') {
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
      }
      setIsPlaying(false);
      return;
    }

    if (!audio) return;
    setIsLoadingAudio(true);
    try {
      const resolvedUrl = await resolveSongAudioUrl(song);
      audio.src = resolvedUrl;
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      setIsPlaying(false);
      setAudioError(err instanceof Error ? err.message : '오디오를 재생할 수 없습니다.');
    } finally {
      setIsLoadingAudio(false);
    }
  }

  async function handleToggleMiniPlayer() {
    const audio = audioRef.current;
    if (!audio || !currentSong || currentSong.sourceType !== 'file') return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('오디오 재생에 실패했습니다.');
      }
    }
  }

  function handleSeek(time: number) {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }

  function handleClosePlayer() {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setCurrentSong(null);
  }

  async function handleToggleLike(song: Song) {
    if (mySongIds.has(song.id)) {
      setRuntimeNotice('본인이 등록한 곡에는 좋아요를 누를 수 없습니다.');
      return;
    }

    const alreadyLiked = likedIds.has(song.id);
    const nextSet = new Set(likedIds);
    if (alreadyLiked) {
      nextSet.delete(song.id);
    } else {
      nextSet.add(song.id);
    }
    setLikedIds(nextSet);
    saveIdSet(LIKED_STORAGE_KEY, nextSet);

    try {
      await toggleLike(song.id, alreadyLiked);
    } catch (err) {
      // Revert optimistic local toggle on failure
      setLikedIds(likedIds);
      saveIdSet(LIKED_STORAGE_KEY, likedIds);
      setRuntimeNotice(err instanceof Error ? err.message : '좋아요 처리 중 오류가 발생했습니다.');
    }
  }

  async function handleReaction(song: Song, key: ReactionKey) {
    try {
      await incrementReaction(song.id, key);
    } catch (err) {
      setRuntimeNotice(err instanceof Error ? err.message : '반응 등록 중 오류가 발생했습니다.');
    }
  }

  async function handleDeleteSong(songId: string) {
    try {
      await deleteSongAsTeacher(songId, teacherPasscode);
      if (currentSong?.id === songId) {
        handleClosePlayer();
      }
      setRuntimeNotice('선택한 곡이 삭제되었습니다.');
    } catch (err) {
      setRuntimeNotice(err instanceof Error ? err.message : '곡 삭제에 실패했습니다.');
    }
  }

  function handleClearRecentHistory() {
    clearRecentSongs();
    setRecentEntries([]);
  }

  const hasSunoEmbed =
    currentSong?.sourceType === 'link' && Boolean(getSunoEmbedUrl(currentSong.audioUrl));

  return (
    <div
      className={`min-h-screen bg-[#070912] text-slate-100 flex flex-col ${
        hasSunoEmbed ? 'pb-64' : currentSong ? 'pb-24' : ''
      }`}
    >
      <TopBar
        isTeacherMode={isTeacherMode}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Firebase Missing / Offline Recovery Banner */}
        {connectionWarning && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Firebase Firestore 연결 확인 필요</span>
            </div>
            <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
              {connectionWarning}
            </p>
            <p className="text-xs text-slate-300">
              AI Studio 채팅창에서 다음 복구 명령어를 입력하면 즉시 연결할 수 있습니다:{' '}
              <code className="px-2 py-0.5 rounded bg-black/50 text-cyan-300 font-mono">
                metadata.json에 있는 파이어베이스 설정값들을 기반으로 .env 파일을 생성하고 firebase.js에 정상 연결해줘.
              </code>
            </p>
          </div>
        )}

        {/* Teacher Active Mode Banner */}
        {isTeacherMode && (
          <div className="rounded-xl border border-pink-400/40 bg-pink-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-pink-100">
              <ShieldCheck className="w-4 h-4 text-pink-400 shrink-0" />
              <span>
                <strong>교사 관리 모드 활성화됨</strong> — 각 곡 카드와 감상평의 삭제 버튼을 통해
                부적절한 게시물을 즉시 정리할 수 있습니다.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-pink-500/20 border border-pink-400/40 text-pink-200 hover:bg-pink-500/30 cursor-pointer whitespace-nowrap"
            >
              관리 설정
            </button>
          </div>
        )}

        {/* Runtime Notice Toast */}
        {runtimeNotice && (
          <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-3 flex items-center justify-between gap-3 text-xs text-cyan-200">
            <span>{runtimeNotice}</span>
            <button
              type="button"
              onClick={() => setRuntimeNotice(null)}
              className="text-cyan-300 hover:text-white underline cursor-pointer"
            >
              닫기
            </button>
          </div>
        )}

        {/* Hero Section */}
        <HeroSection songs={songs} onOpenUpload={() => setUploadOpen(true)} />

        {/* Real-time TOP 3 Neon Chart (Grade TOP 3 & Class TOP 3 Sheets) */}
        <TopChartBanner
          songs={songs}
          currentSongId={currentSong?.id ?? null}
          isPlaying={isPlaying}
          isTeacherMode={isTeacherMode}
          studentInfoMap={studentInfoMap}
          onPlaySong={handlePlaySong}
        />

        {/* Track Feed Section */}
        <section id="track-feed" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">전체 AI 트랙</h2>
              <p className="text-xs text-slate-400 mt-1">
                실시간으로 공유되는 학급 친구들의 AI 작곡 작품을 감상하고 반응해 보세요
              </p>
            </div>

            {/* Sort & Search Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:flex-initial sm:w-60">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="곡 제목, 닉네임, 장르 검색"
                  className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-[#0E1322] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div
                className="flex items-center gap-1 p-1 rounded-lg bg-[#0E1322] border border-white/10"
                role="tablist"
                aria-label="정렬 기준"
              >
                {(
                  [
                    { id: 'latest', label: '최신순' },
                    { id: 'popular', label: '인기순' },
                    { id: 'views', label: '조회순' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={sortBy === tab.id}
                    onClick={() => setSortBy(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      sortBy === tab.id
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Class & Genre Filter Bars */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 shrink-0 mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>학급별 모아보기</span>
              </span>
              {classFilters.map((cls) => {
                const count =
                  cls === '전체'
                    ? songs.length
                    : songs.filter((s) => s.className === cls).length;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelectedClass(cls)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedClass === cls
                        ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                        : 'bg-[#0E1322] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    <span>{cls}</span>
                    <span className="font-mono-num text-[11px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center gap-2 overflow-x-auto pb-1"
              role="tablist"
              aria-label="장르별 모아보기"
            >
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 shrink-0 mr-1">
                <Tag className="w-3.5 h-3.5" />
                <span>장르별 모아보기</span>
              </span>
              {genreFilters.map((genre) => {
                const count =
                  genre === '전체'
                    ? classScopedSongs.length
                    : classScopedSongs.filter((s) => s.genre === genre).length;
                return (
                  <button
                    key={genre}
                    type="button"
                    role="tab"
                    aria-selected={selectedGenre === genre}
                    onClick={() => setSelectedGenre(genre)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedGenre === genre
                        ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                        : 'bg-[#0E1322] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    <span>{genre}</span>
                    <span className="font-mono-num text-[11px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track Grid */}
          {loadingSongs ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-56 rounded-2xl border border-white/10 bg-[#0E1322] animate-pulse p-5"
                />
              ))}
            </div>
          ) : filteredSongs.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0E1322] py-14 px-6 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                <Music className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-white">
                  {songs.length === 0
                    ? '아직 등록된 AI 음악이 없습니다'
                    : '선택한 조건에 맞는 곡이 없습니다'}
                </h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {songs.length === 0
                    ? 'Suno 등으로 만든 나만의 첫 번째 곡을 등록하여 우리 반 차트의 주인공이 되어 보세요.'
                    : '다른 학급이나 장르 필터를 선택하거나 검색어를 지워 전체 트랙을 확인해 보세요.'}
                </p>
              </div>
              {songs.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>첫 번째 곡 등록하기</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClass('전체');
                    setSelectedGenre('전체');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span>필터 초기화</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSongs.map((song) => (
                <TrackCard
                  key={song.id}
                  song={song}
                  isCurrent={currentSong?.id === song.id}
                  isPlaying={isPlaying}
                  isLiked={likedIds.has(song.id)}
                  isOwnSong={mySongIds.has(song.id)}
                  isTeacherMode={isTeacherMode}
                  teacherPasscode={teacherPasscode}
                  studentInfo={studentInfoMap[song.id]}
                  onPlay={handlePlaySong}
                  onToggleLike={handleToggleLike}
                  onReact={handleReaction}
                  onDeleteSong={handleDeleteSong}
                />
              ))}
            </div>
          )}
        </section>

        {/* Classroom Privacy & Safety Notice Section */}
        <section
          id="privacy-guide"
          className="rounded-2xl border border-white/10 bg-[#0B0F1C] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-cyan-300">개인정보 보호 & 시상 확인</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              학생들에게는 아티스트 닉네임만 공개되며, 학번·이름은 암호화되어 교사 관리
              비밀번호를 입력한 관리자만 TOP 3 시상 시 확인할 수 있습니다.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-pink-300">음원 등록 안내</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Suno 등 AI 작곡 플랫폼에서 생성한 곡의 공유 링크(URL)를 등록하여 용량 제한 없이
              친구들과 빠르고 안정적으로 감상합니다.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-violet-300">건전한 소통 & 교사 관리</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              입력 글자 수 제한과 Firestore 보안 규칙으로 남용을 방지하며, 부적절한 글은 교사
              관리 모드에서 즉시 삭제됩니다.
            </p>
          </div>
        </section>

        {/* Per-Class Popular TOP 3 Panel */}
        <ClassTopThreeSection
          songs={songs}
          loadingSongs={loadingSongs}
          currentSongId={currentSong?.id ?? null}
          isPlaying={isPlaying}
          isTeacherMode={isTeacherMode}
          studentInfoMap={studentInfoMap}
          onPlaySong={handlePlaySong}
        />

        {/* Recently Played Tracks (persisted in localStorage) */}
        <RecentlyPlayedSection
          entries={recentEntries}
          songs={songs}
          loadingSongs={loadingSongs}
          currentSongId={currentSong?.id ?? null}
          isPlaying={isPlaying}
          onPlaySong={handlePlaySong}
          onClearHistory={handleClearRecentHistory}
        />

        {/* 1st Grade Real-time TOP 10 Chart */}
        <TopTenChartSection
          songs={songs}
          loadingSongs={loadingSongs}
          currentSongId={currentSong?.id ?? null}
          isPlaying={isPlaying}
          isTeacherMode={isTeacherMode}
          studentInfoMap={studentInfoMap}
          onPlaySong={handlePlaySong}
        />
      </main>

      {/* Quiet Footer with Teacher Admin quick button */}
      <footer className="border-t border-white/10 bg-[#070912]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>ClassWave — 효양고등학교 AI 음악 공유 스튜디오</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-pink-300 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isTeacherMode ? '교사 관리 모드 중' : '교사 관리'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <SongUploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreated={(createdSongId) => {
          setMySongIds((prev) => {
            const next = new Set(prev);
            next.add(createdSongId);
            saveIdSet(MY_SONGS_STORAGE_KEY, next);
            return next;
          });
          setRuntimeNotice('새 AI 음악이 성공적으로 등록되었습니다! (본인 곡은 좋아요·조회수 점수에 반영되지 않습니다)');
        }}
      />

      <AdminModal
        isOpen={adminModalOpen}
        isTeacherMode={isTeacherMode}
        hasPrivateKey={Boolean(teacherPrivateKey)}
        onClose={() => setAdminModalOpen(false)}
        onUnlockWithPasscode={(pass, privKey) => {
          setTeacherPasscode(pass);
          setTeacherPrivateKey(privKey);
          setIsTeacherMode(true);
        }}
        onUnlockWithGoogle={() => {
          setTeacherPasscode(null);
          setIsTeacherMode(true);
        }}
        onExitTeacherMode={() => {
          setTeacherPasscode(null);
          setTeacherPrivateKey(null);
          setStudentInfoMap({});
          setIsTeacherMode(false);
        }}
      />

      {/* Persistent Bottom Neon Mini Audio Player */}
      <MiniPlayer
        song={currentSong}
        isPlaying={isPlaying}
        isLoadingAudio={isLoadingAudio}
        audioError={audioError}
        currentTime={currentTime}
        duration={duration}
        onTogglePlay={handleToggleMiniPlayer}
        onSeek={handleSeek}
        onClose={handleClosePlayer}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MusicStudioApp />
    </ErrorBoundary>
  );
}
