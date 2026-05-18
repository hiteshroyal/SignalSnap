export default function LivePulse({ size = 'md', label = 'LIVE' }) {
  const sizeClass = size === 'sm' ? 'w-2 h-2' : 'w-3 h-3';

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`relative flex ${sizeClass}`}>
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75`} />
        <span className={`relative inline-flex rounded-full ${sizeClass} bg-emerald-500`} />
      </span>
      {label && (
        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest transition-colors">
          {label}
        </span>
      )}
    </span>
  );
}
