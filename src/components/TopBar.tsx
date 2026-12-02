import { Plus, ShieldCheck } from 'lucide-react';

interface TopBarProps {
  isTeacherMode: boolean;
  onOpenUpload: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({ isTeacherMode, onOpenUpload, onOpenAdmin }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#070912]/85 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-300 transition-colors"
        >
          ClassWave
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <a
            href="#top-chart"
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            실시간 TOP 3
          </a>
          <a
            href="#track-feed"
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            전체 트랙
          </a>
          <a
            href="#recently-played"
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            최근 감상
          </a>
          <a
            href="#privacy-guide"
            className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            이용 안내
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isTeacherMode ? 'text-pink-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isTeacherMode ? '교사 관리 중' : '교사 관리'}</span>
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 shadow-[0_0_20px_-4px_rgba(34,211,238,0.55)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Plus className="w-4 h-4" />
            <span>곡 등록하기</span>
          </button>
        </div>
      </div>
    </header>
  );
}
