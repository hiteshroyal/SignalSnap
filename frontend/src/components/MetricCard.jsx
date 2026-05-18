import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function MetricCard({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'brand', loading = false }) {
  const colorMap = {
    brand: 'from-brand-100 to-brand-50 border-brand-200 text-brand-600 dark:from-brand-500/20 dark:to-brand-600/10 dark:border-brand-500/20 dark:text-brand-400',
    emerald: 'from-emerald-100 to-emerald-50 border-emerald-200 text-emerald-600 dark:from-emerald-500/20 dark:to-emerald-600/10 dark:border-emerald-500/20 dark:text-emerald-400',
    red: 'from-red-100 to-red-50 border-red-200 text-red-600 dark:from-red-500/20 dark:to-red-600/10 dark:border-red-500/20 dark:text-red-400',
    amber: 'from-amber-100 to-amber-50 border-amber-200 text-amber-600 dark:from-amber-500/20 dark:to-amber-600/10 dark:border-amber-500/20 dark:text-amber-400',
    purple: 'from-purple-100 to-purple-50 border-purple-200 text-purple-600 dark:from-purple-500/20 dark:to-purple-600/10 dark:border-purple-500/20 dark:text-purple-400',
  };

  const iconClass = colorMap[color] || colorMap.brand;

  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-emerald-600 dark:text-emerald-400' : trend === 'down' ? 'text-red-600 dark:text-red-400' : 'text-slate-400 dark:text-gray-500';

  return (
    <div className="glass-card p-5 flex flex-col gap-4 relative overflow-hidden">
      {/* Background glow */}
      <div className={`absolute -top-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-10 dark:opacity-20 transition-colors duration-500 ${
        color === 'brand' ? 'bg-brand-500' :
        color === 'emerald' ? 'bg-emerald-500' :
        color === 'red' ? 'bg-red-500' :
        color === 'amber' ? 'bg-amber-500' :
        'bg-purple-500'
      }`} />

      {/* Header */}
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-gray-400 uppercase tracking-wider transition-colors">{title}</p>
          <div className="mt-2">
            {loading ? (
              <div className="h-8 w-24 bg-slate-200 dark:bg-white/[0.06] rounded-lg animate-pulse" />
            ) : (
              <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums transition-colors">{value}</p>
            )}
          </div>
        </div>

        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${iconClass} flex items-center justify-center border flex-shrink-0 transition-colors`}>
          {Icon && <Icon size={18} />}
        </div>
      </div>

      {/* Bottom */}
      <div className="flex items-center justify-between relative z-10">
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{subtitle}</p>
        )}
        {trendValue !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trendColor}`}>
            <TrendIcon size={12} />
            <span>{trendValue}</span>
          </div>
        )}
      </div>
    </div>
  );
}
