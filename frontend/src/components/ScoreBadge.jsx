export default function ScoreBadge({ score, size = 'md', showBar = false }) {
  const getColor = (s) => {
    if (s >= 80) return { ring: 'stroke-red-500 dark:stroke-red-400', class: 'score-hot', label: 'HOT' };
    if (s >= 60) return { ring: 'stroke-orange-500 dark:stroke-orange-400', class: 'score-warm', label: 'WARM' };
    if (s >= 40) return { ring: 'stroke-yellow-500 dark:stroke-yellow-400', class: 'score-medium', label: 'MED' };
    return { ring: 'stroke-blue-500 dark:stroke-blue-400', class: 'score-cold', label: 'COLD' };
  };

  const color = getColor(score);

  if (size === 'circle') {
    const radius = 20;
    const circumference = 2 * Math.PI * radius;
    const progress = (score / 100) * circumference;

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="relative w-16 h-16">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 50 50">
            <circle
              cx="25" cy="25" r={radius}
              fill="none"
              className="stroke-slate-200 dark:stroke-white/[0.06] transition-colors"
              strokeWidth="4"
            />
            <circle
              cx="25" cy="25" r={radius}
              fill="none"
              className={color.ring}
              strokeWidth="4"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - progress}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-sm font-bold ${color.class}`}>{score}</span>
          </div>
        </div>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors ${color.class}`}>
          {color.label}
        </span>
      </div>
    );
  }

  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1';

  return (
    <div className="flex items-center gap-2">
      <span className={`font-bold tabular-nums rounded-lg border transition-colors ${color.class} ${sizeClass}`}>
        {score}
      </span>
      {showBar && (
        <div className="flex-1 h-1.5 bg-slate-200 dark:bg-white/[0.06] rounded-full overflow-hidden min-w-[60px] transition-colors">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              score >= 80 ? 'bg-red-400' :
              score >= 60 ? 'bg-orange-400' :
              score >= 40 ? 'bg-yellow-400' :
              'bg-blue-400'
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
      )}
    </div>
  );
}
