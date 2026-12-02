import { useState, type FormEvent } from 'react';
import { AlertCircle, Link2, Lock, ShieldCheck, X } from 'lucide-react';
import { createSong, isValidHttpUrl } from '../services/musicService';
import {
  CLASS_OPTIONS,
  COVER_ARTWORKS,
  GENRES,
  LIMITS,
  type Genre,
} from '../types/music';

interface SongUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (songId: string) => void;
}

export function SongUploadModal({ isOpen, onClose, onCreated }: SongUploadModalProps) {
  const [className, setClassName] = useState<string>(CLASS_OPTIONS[0]);
  const [artistName, setArtistName] = useState('');
  const [studentInfo, setStudentInfo] = useState('');
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<Genre>('K-Pop');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [coverIndex, setCoverIndex] = useState(0);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progressMsg, setProgressMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!CLASS_OPTIONS.includes(className as (typeof CLASS_OPTIONS)[number])) {
      setErrorMsg('학급/반(1학년 1반~5반)을 선택해 주세요.');
      return;
    }
    if (!artistName.trim()) {
      setErrorMsg('공개 아티스트 닉네임을 입력해 주세요.');
      return;
    }
    if (!studentInfo.trim()) {
      setErrorMsg('시상 확인용 학번과 이름을 입력해 주세요. (관리자만 확인 가능)');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('곡 제목을 입력해 주세요.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('곡 소개를 입력해 주세요.');
      return;
    }
    if (!isValidHttpUrl(externalUrl)) {
      setErrorMsg('올바른 Suno 공유 링크(https://...)를 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setProgressMsg('곡 정보 등록 중...');
    try {
      const createdSongId = await createSong(
        {
          className,
          artistName,
          studentInfo,
          title,
          genre,
          description,
          sourceType: 'link',
          externalUrl,
          coverIndex,
        },
        (msg) => setProgressMsg(msg)
      );
      setArtistName('');
      setStudentInfo('');
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setProgressMsg(null);
      onCreated(createdSongId);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '곡 등록 중 오류가 발생했습니다.');
      setProgressMsg(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-cyan-400/30 bg-[#0E1322] shadow-[0_0_40px_-10px_rgba(6,182,212,0.3)] overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-bold text-white">
              새 AI 음악 등록하기
            </h2>
            <p className="text-xs text-slate-400">
              Suno에서 만든 나만의 AI 음악 링크를 우리 반 차트에 올려 보세요
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Privacy & Encryption Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <strong>공개/비공개 분리 안내:</strong> 다른 학생들에게는{' '}
              <span className="text-cyan-300 font-semibold">아티스트 닉네임</span>만 공개됩니다.{' '}
              <span className="text-pink-300 font-semibold">학번/이름</span>은 TOP 3 시상 확인을
              위해 암호화되어 저장되며, 교사 관리자만 비밀번호로 열람할 수 있습니다.
            </div>
          </div>

          {/* Class Selector (1학년 1반 ~ 1학년 5반 only) */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              학급 / 반 선택 (1학년 1반~5반) <span className="text-pink-400">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {CLASS_OPTIONS.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassName(cls)}
                  className={`px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    className === cls
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-semibold'
                      : 'bg-[#070912] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {/* Public Nickname & Private Student ID/Name Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-300">
                  아티스트 닉네임 (누구나 공개) <span className="text-pink-400">*</span>
                </label>
                <span className="text-slate-500 font-mono-num">
                  {artistName.length}/{LIMITS.ARTIST_MAX}
                </span>
              </div>
              <input
                type="text"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                maxLength={LIMITS.ARTIST_MAX}
                placeholder="예: 네온작곡가 (실명 자제)"
                className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-1 font-medium text-pink-200">
                  <Lock className="w-3 h-3 text-pink-400" />
                  <span>
                    학번 / 이름 (교사만 열람) <span className="text-pink-400">*</span>
                  </span>
                </label>
                <span className="text-slate-500 font-mono-num">
                  {studentInfo.length}/{LIMITS.STUDENT_INFO_MAX}
                </span>
              </div>
              <input
                type="text"
                value={studentInfo}
                onChange={(e) => setStudentInfo(e.target.value)}
                maxLength={LIMITS.STUDENT_INFO_MAX}
                placeholder="예: 10105 홍길동 (TOP 3 시상용)"
                className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-pink-400/25 text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400"
              />
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-slate-300">
                곡 제목 <span className="text-pink-400">*</span>
              </label>
              <span className="text-slate-500 font-mono-num">
                {title.length}/{LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={LIMITS.TITLE_MAX}
              placeholder="예: 2040 서울의 야경"
              className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Genre */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              장르 태그 <span className="text-pink-400">*</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    genre === g
                      ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                      : 'bg-[#070912] border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-slate-300">
                곡 소개 <span className="text-pink-400">*</span>
              </label>
              <span className="text-slate-500 font-mono-num">
                {description.length}/{LIMITS.DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={LIMITS.DESCRIPTION_MAX}
              rows={3}
              placeholder="이 곡에 담긴 이야기나 분위기, 감상 포인트를 자유롭게 소개해 주세요."
              className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
            />
          </div>

          {/* Suno Share Link URL */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Link2 className="w-3.5 h-3.5 text-cyan-300" />
              <span>
                Suno 공유 링크 URL <span className="text-pink-400">*</span>
              </span>
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              maxLength={LIMITS.URL_MAX}
              placeholder="https://suno.com/song/..."
              className="w-full px-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <p className="text-[11px] text-slate-400">
              Suno에서 곡을 공개(Public) 설정한 뒤 <code className="text-cyan-300">https://suno.com/song/...</code>{' '}
              전체 주소를 붙여넣으면 웹앱 안의 플레이어에서 바로 재생됩니다.
            </p>
          </div>

          {/* Cover Style Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-slate-300">앨범 커버 테마</label>
              <span className="text-slate-400 font-mono-num">{COVER_ARTWORKS.length}종</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {COVER_ARTWORKS.map((cover, idx) => (
                <button
                  key={cover.label}
                  type="button"
                  onClick={() => setCoverIndex(idx)}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    coverIndex === idx
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]'
                      : 'border-white/10 bg-[#070912] hover:border-white/25'
                  }`}
                >
                  <img
                    src={cover.src}
                    alt={cover.label}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/10"
                  />
                  <span className="text-xs font-medium text-slate-200 truncate">
                    {cover.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Error / Progress */}
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {progressMsg && (
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200">
              {progressMsg}
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? '등록 중...' : '곡 등록 완료'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
