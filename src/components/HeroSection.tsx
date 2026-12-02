import { Disc3, Plus } from 'lucide-react';
import { HERO_BACKDROP_IMAGE, type Song } from '../types/music';

interface HeroSectionProps {
  songs: Song[];
  onOpenUpload: () => void;
}

export function HeroSection({ songs, onOpenUpload }: HeroSectionProps) {
  const totalTracks = songs.length;
  const totalViews = songs.reduce((acc, s) => acc + s.views, 0);
  const activeClasses = new Set(songs.map((s) => s.className)).size;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D1221]">
      {/* Background visual with fallback gradient & contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/50 via-[#0B0F1A] to-violet-950/50">
        <img
          src={HERO_BACKDROP_IMAGE}
          alt="네온 스튜디오 사운드웨이브 배경"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070912]/95 via-[#070912]/80 to-[#070912]/55" />
      </div>

      <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-11 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-cyan-300/60 shadow-[0_0_24px_-4px_rgba(34,211,238,0.55)] overflow-hidden bg-[#0F1B66] flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/_______0d623b8c.png"
                alt="효양고등학교 교표"
                className="w-full h-full object-cover scale-[1.12]"
              />
            </div>
            <p className="text-base sm:text-lg font-semibold tracking-wide text-cyan-300">
              효양고등학교 AI 작곡 스트리밍 플랫폼
            </p>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight [text-wrap:balance] drop-shadow-[0_0_24px_rgba(34,211,238,0.22)]">
            2040년, 나의 서른 즈음에
          </h1>
          <p className="font-display text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-pink-300 to-violet-300 [text-wrap:balance]">
            MISSION 2040년 대한민국 TOP 10 히트곡을 창작하라!
          </p>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            Suno 등 AI 작곡 도구로 미래의 나에게 들려줄 음악을 만들고 친구들과 공유해 보세요.
            실명이나 학번 대신 활동 닉네임으로 안전하게 소통하며 실시간 차트를 채워갑니다.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 shadow-[0_0_24px_-4px_rgba(34,211,238,0.5)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>내 AI 음악 올리기</span>
            </button>
            <a
              href="#top-chart"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-200 border border-white/15 bg-white/5 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Disc3 className="w-4 h-4 text-pink-400" />
              <span>TOP 3 차트 듣기</span>
            </a>
          </div>
        </div>

        {/* Clean numeric telemetry grid */}
        <div className="grid grid-cols-3 gap-6 sm:gap-8 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-8 shrink-0">
          <div>
            <div className="text-xs text-slate-400">등록된 트랙</div>
            <div className="mt-1 text-2xl sm:text-3xl font-bold text-white font-mono-num">
              {totalTracks}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">누적 감상</div>
            <div className="mt-1 text-2xl sm:text-3xl font-bold text-cyan-300 font-mono-num">
              {totalViews}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">참여 학급</div>
            <div className="mt-1 text-2xl sm:text-3xl font-bold text-pink-300 font-mono-num">
              {activeClasses}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
