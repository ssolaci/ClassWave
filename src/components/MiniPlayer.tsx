import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Volume2,
  X,
} from 'lucide-react';
import { getSunoEmbedUrl } from '../lib/suno';
import { COVER_ARTWORKS, type Song } from '../types/music';
import { EqualizerBars } from './EqualizerBars';

interface MiniPlayerProps {
  song: Song | null;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  audioError: string | null;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onClose: () => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MiniPlayer({
  song,
  isPlaying,
  isLoadingAudio,
  audioError,
  currentTime,
  duration,
  onTogglePlay,
  onSeek,
  onClose,
}: MiniPlayerProps) {
  const [embedExpanded, setEmbedExpanded] = useState(true);

  // Automatically expand in-app Suno embed player whenever a new Suno track is selected
  useEffect(() => {
    if (song?.id) {
      setEmbedExpanded(true);
    }
  }, [song?.id]);

  if (!song) return null;

  const cover = COVER_ARTWORKS[song.coverIndex % COVER_ARTWORKS.length];
  const sunoEmbedUrl = song.sourceType === 'link' ? getSunoEmbedUrl(song.audioUrl) : null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 bg-[#0A0E1B]/95 backdrop-blur-lg border-t border-cyan-400/40 shadow-[0_-12px_36px_-10px_rgba(6,182,212,0.3)]"
      role="region"
      aria-label="하단 미니 오디오 플레이어"
    >
      {/* Expandable In-App Suno Embed Player */}
      {sunoEmbedUrl && (
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all ${
            embedExpanded ? 'pt-3 pb-1 block' : 'hidden'
          }`}
        >
          <div className="rounded-xl overflow-hidden border border-cyan-400/25 bg-[#070912]">
            <iframe
              key={sunoEmbedUrl}
              src={sunoEmbedUrl}
              title={`${song.title} Suno 인앱 플레이어`}
              width="100%"
              height="156"
              allow="autoplay; clipboard-write; encrypted-media"
              loading="lazy"
              className="w-full h-[156px] border-0 block"
            />
          </div>
        </div>
      )}

      {/* Control Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
        {/* Left: Track summary + Equalizer */}
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-initial sm:w-64">
          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/15 bg-slate-900">
            <img
              src={cover.src}
              alt={song.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white truncate">{song.title}</span>
              <EqualizerBars
                isPlaying={song.sourceType === 'file' ? isPlaying : true}
                accent={cover.accent}
              />
            </div>
            <p className="text-xs text-slate-400 truncate">
              {song.artistName} · {song.className}
            </p>
          </div>
        </div>

        {/* Center: Audio Scrubber or Suno Embed Controls + Backup External Link */}
        {song.sourceType === 'file' ? (
          <div className="hidden sm:flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isLoadingAudio}
              aria-label={isPlaying ? '일시정지' : '재생'}
              className="w-9 h-9 rounded-full bg-cyan-400 text-slate-950 hover:bg-cyan-300 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <span className="text-xs text-slate-400 font-mono-num w-10 text-right">
              {formatSeconds(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={duration || 100}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="재생 위치 이동"
              className="flex-1 accent-cyan-400 cursor-pointer h-1.5 bg-white/15 rounded-lg"
            />

            <span className="text-xs text-slate-400 font-mono-num w-10">
              {formatSeconds(duration)}
            </span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-3 flex-1 justify-center">
            <Volume2 className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="text-xs text-slate-300 truncate max-w-sm">
              {sunoEmbedUrl
                ? 'Suno 인앱 플레이어가 연결되었습니다. 재생이 안 되면 새 창 열기를 눌러 주세요.'
                : '단축 링크 또는 외부 링크입니다. 아래 새 창 열기 버튼으로 감상해 주세요.'}
            </span>
            {sunoEmbedUrl && (
              <button
                type="button"
                onClick={() => setEmbedExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {embedExpanded ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>플레이어 접기</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>플레이어 펼치기</span>
                  </>
                )}
              </button>
            )}
            <a
              href={song.audioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>새 창 열기</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Right: Mobile quick action + Close */}
        <div className="flex items-center gap-2 shrink-0">
          {song.sourceType === 'file' ? (
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isLoadingAudio}
              aria-label={isPlaying ? '일시정지' : '재생'}
              className="sm:hidden w-9 h-9 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer"
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
          ) : (
            <div className="sm:hidden flex items-center gap-1.5">
              {sunoEmbedUrl && (
                <button
                  type="button"
                  onClick={() => setEmbedExpanded((prev) => !prev)}
                  aria-label={embedExpanded ? '플레이어 접기' : '플레이어 펼치기'}
                  className="p-2 rounded-lg border border-white/15 bg-white/5 text-slate-200 cursor-pointer"
                >
                  {embedExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              )}
              <a
                href={song.audioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-400 text-slate-950 whitespace-nowrap"
              >
                <span>새 창</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {audioError && (
            <span className="hidden lg:inline text-xs text-rose-400">{audioError}</span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="플레이어 닫기"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
