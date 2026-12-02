import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  Heart,
  MessageSquare,
  Music2,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import {
  COVER_ARTWORKS,
  REACTION_META,
  type ReactionKey,
  type Song,
} from '../types/music';
import { CommentsPanel } from './CommentsPanel';
import { EqualizerBars } from './EqualizerBars';

interface TrackCardProps {
  song: Song;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  isOwnSong: boolean;
  isTeacherMode: boolean;
  teacherPasscode: string | null;
  studentInfo?: string;
  onPlay: (song: Song) => void;
  onToggleLike: (song: Song) => void;
  onReact: (song: Song, key: ReactionKey) => void;
  onDeleteSong: (songId: string) => Promise<void>;
}

function formatRelativeTime(song: Song): string {
  const millis = song.createdAt?.toMillis?.();
  if (!millis) return '방금 전';
  const diffSec = Math.max(0, Math.floor((Date.now() - millis) / 1000));
  if (diffSec < 60) return '방금 전';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}일 전`;
}

export function TrackCard({
  song,
  isCurrent,
  isPlaying,
  isLiked,
  isOwnSong,
  isTeacherMode,
  teacherPasscode,
  studentInfo,
  onPlay,
  onToggleLike,
  onReact,
  onDeleteSong,
}: TrackCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
  const isThisPlaying = isCurrent && (song.sourceType === 'file' ? isPlaying : true);

  const activeBorder = isCurrent
    ? cover.accent === 'magenta'
      ? 'neon-border-magenta'
      : cover.accent === 'violet'
      ? 'neon-border-violet'
      : 'neon-border-cyan'
    : 'border-white/10 hover:border-white/20';

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDeleteSong(song.id);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <article
      className={`rounded-2xl border bg-[#0E1322] p-5 transition-all duration-200 flex flex-col justify-between ${activeBorder}`}
    >
      <div>
        {/* Top row: Artwork + Track Metadata + Play Button */}
        <div className="flex items-start gap-4">
          <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10">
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
              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                <EqualizerBars isPlaying={isThisPlaying} accent={cover.accent} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            {/* Unboxed Metadata with middot separator */}
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-400">
              <span className="text-cyan-300 font-medium">{song.className}</span>
              <span aria-hidden="true">·</span>
              <span>{song.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(song)}</span>
            </div>

            <h3 className="text-lg font-semibold text-white truncate" title={song.title}>
              {song.title}
            </h3>

            <p className="text-sm text-slate-300 truncate">{song.artistName}</p>

            {isOwnSong && (
              <p className="text-xs text-cyan-300/90 truncate">
                내 등록 곡 · 본인 좋아요 및 조회수 미반영
              </p>
            )}

            {isTeacherMode && studentInfo && (
              <p className="text-xs font-medium text-pink-300 truncate">
                교사 확인 · {studentInfo}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onPlay(song)}
            aria-label={`${song.title} 재생`}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              isThisPlaying
                ? 'bg-pink-500 text-white shadow-[0_0_18px_rgba(236,72,153,0.55)]'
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
        </div>

        {/* Description / AI Prompt */}
        <p className="mt-3.5 text-sm text-slate-300 leading-relaxed line-clamp-2">
          {song.description}
        </p>

        {/* Direct External Link Quick Action when sourceType is link */}
        {song.sourceType === 'link' && (
          <div className="mt-2.5">
            <a
              href={song.audioUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (!isCurrent) {
                  onPlay(song);
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 underline underline-offset-4"
            >
              <span>새 창에서 음원 바로듣기</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>

      {/* Bottom Interactive Toolbar */}
      <div className="mt-4 pt-3.5 border-t border-white/10 space-y-3">
        {/* Emoji Reactions */}
        <div className="flex flex-wrap items-center gap-1.5">
          {REACTION_META.map((reaction) => (
            <button
              key={reaction.key}
              type="button"
              onClick={() => onReact(song, reaction.key)}
              title={reaction.label}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white/[0.04] border border-white/10 text-slate-200 hover:border-violet-400/50 hover:bg-violet-500/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{reaction.emoji}</span>
              <span className="hidden sm:inline text-slate-400">{reaction.label}</span>
              <span className="font-mono-num text-slate-100 font-medium">
                {song.reactions[reaction.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Like, Views, Comments Toggle, Teacher Delete */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isOwnSong}
              onClick={() => onToggleLike(song)}
              title={
                isOwnSong
                  ? '본인이 등록한 곡에는 좋아요를 누를 수 없습니다'
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isOwnSong
                  ? 'bg-white/[0.02] border border-white/10 text-slate-400 opacity-65 cursor-not-allowed'
                  : isLiked
                  ? 'bg-pink-500/20 border border-pink-400/50 text-pink-300 cursor-pointer'
                  : 'bg-white/[0.04] border border-white/10 text-slate-300 hover:border-pink-400/40 hover:text-pink-300 cursor-pointer'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked && !isOwnSong ? 'fill-pink-400 text-pink-400' : ''}`} />
              <span>좋아요</span>
              <span className="font-mono-num">{song.likes}</span>
            </button>

            <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-mono-num">
              <Eye className="w-3.5 h-3.5" />
              <span>{song.views}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isTeacherMode && (
              <>
                {confirmDelete ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDelete}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500 text-white hover:bg-rose-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {deleting ? '삭제 중...' : '삭제 확인'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1.5 rounded-lg text-xs bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="곡 삭제 (교사 관리)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-400 border border-rose-500/30 hover:bg-rose-500/15 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>삭제</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => setCommentsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/[0.04] border border-white/10 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>감상평</span>
              {commentsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Comments Accordion */}
      {commentsOpen && (
        <CommentsPanel
          songId={song.id}
          isTeacherMode={isTeacherMode}
          teacherPasscode={teacherPasscode}
        />
      )}
    </article>
  );
}
