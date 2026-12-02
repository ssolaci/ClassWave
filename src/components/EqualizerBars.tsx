interface EqualizerBarsProps {
  isPlaying: boolean;
  accent?: 'cyan' | 'magenta' | 'violet';
}

export function EqualizerBars({ isPlaying, accent = 'cyan' }: EqualizerBarsProps) {
  const colorClass =
    accent === 'magenta'
      ? 'bg-pink-400'
      : accent === 'violet'
      ? 'bg-violet-400'
      : 'bg-cyan-400';

  return (
    <div
      className="flex items-end gap-0.5 h-4 w-4"
      aria-label={isPlaying ? '재생 중 이퀄라이저' : '대기 중'}
    >
      <span
        className={`w-0.5 rounded-full ${colorClass} ${isPlaying ? 'eq-bar h-full' : 'h-1.5 opacity-60'}`}
      />
      <span
        className={`w-0.5 rounded-full ${colorClass} ${isPlaying ? 'eq-bar eq-bar-2 h-full' : 'h-2.5 opacity-60'}`}
      />
      <span
        className={`w-0.5 rounded-full ${colorClass} ${isPlaying ? 'eq-bar eq-bar-3 h-full' : 'h-2 opacity-60'}`}
      />
      <span
        className={`w-0.5 rounded-full ${colorClass} ${isPlaying ? 'eq-bar eq-bar-4 h-full' : 'h-1 opacity-60'}`}
      />
    </div>
  );
}
