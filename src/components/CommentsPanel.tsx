import { useEffect, useState, type FormEvent } from 'react';
import { Send, Trash2 } from 'lucide-react';
import {
  addComment,
  deleteCommentAsTeacher,
  subscribeComments,
} from '../services/musicService';
import { LIMITS, type CommentItem } from '../types/music';

interface CommentsPanelProps {
  songId: string;
  isTeacherMode: boolean;
  teacherPasscode: string | null;
}

export function CommentsPanel({
  songId,
  isTeacherMode,
  teacherPasscode,
}: CommentsPanelProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeComments(
      songId,
      (items) => {
        setComments(items);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [songId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!authorName.trim() || !content.trim()) {
      setErrorMsg('닉네임과 감상평을 모두 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await addComment(songId, authorName, content);
      setContent('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '댓글 등록에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    try {
      await deleteCommentAsTeacher(songId, commentId, teacherPasscode);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '댓글 삭제에 실패했습니다.');
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>실시간 한 줄 감상평 ({comments.length})</span>
        <span>닉네임 사용 · 실명/학번 자제</span>
      </div>

      {/* Comments list */}
      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-slate-400 py-2">감상평 불러오는 중...</p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            아직 감상평이 없습니다. 첫 번째 응원을 남겨 보세요!
          </p>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className="flex items-start justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-cyan-300 mr-2">{comment.authorName}</span>
                <span className="text-slate-200 break-words">{comment.content}</span>
              </div>
              {isTeacherMode && (
                <div className="shrink-0 flex items-center gap-1">
                  {confirmDeleteId === comment.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="px-2 py-0.5 rounded bg-rose-500 text-white hover:bg-rose-400 transition-colors cursor-pointer"
                      >
                        삭제 확인
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors cursor-pointer"
                      >
                        취소
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(comment.id)}
                      aria-label="댓글 삭제"
                      className="p-1 rounded text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Comment form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            maxLength={LIMITS.ARTIST_MAX}
            placeholder="닉네임 (최대 20자)"
            className="sm:w-36 px-3 py-2 rounded-lg text-xs bg-[#070912] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={LIMITS.COMMENT_MAX}
              placeholder="한 줄 감상평을 남겨 주세요 (최대 150자)"
              className="flex-1 px-3 py-2 rounded-lg text-xs bg-[#070912] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-violet-500 text-white hover:bg-violet-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>등록</span>
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>{errorMsg ? <span className="text-rose-400">{errorMsg}</span> : ''}</span>
          <span className="font-mono-num">
            {content.length}/{LIMITS.COMMENT_MAX}
          </span>
        </div>
      </form>
    </div>
  );
}
