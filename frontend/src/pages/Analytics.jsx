import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  Calendar, TrendingUp, PieChart as PieIcon, BarChart2,
  ArrowUpRight, ArrowDownRight, Activity, Users, Target, Rocket,
  PieChart as PieChartIcon, BarChart as BarChartIcon, LineChart as LineChartIcon
} from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { format } from 'date-fns';

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185', '#f97316'];
const STATUS_COLORS = {
  HOT: '#ef4444',
  ACTIVE: '#22c55e',
  NEW: '#3b82f6',
  QUALIFIED: '#a855f7',
  CONVERTED: '#10b981',
  COLD: '#6b7280',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 dark:bg-[#0c0c1a]/95 border border-slate-200 dark:border-white/[0.08] rounded-xl p-3 shadow-xl backdrop-blur-md">
      <p className="text-xs font-semibold text-slate-900 dark:text-white mb-2">{label}</p>
      <div className="space-y-1.5">
        {payload.map((p, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
              <span className="text-[11px] text-slate-500 dark:text-gray-400 font-medium">{p.name}</span>
            </div>
            <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
              {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/analytics?days=${days}`);
        setData(res.data);
      } catch (err) {
        console.error('Analytics error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [days]);

  const visitsData = useMemo(() => {
    if (!data) return [];
    return data.visitsOverTime.map((d) => ({
      ...d,
      date: format(new Date(d.date), 'MMM d'),
    }));
  }, [data]);

  const leadsData = useMemo(() => {
    if (!data) return [];
    return data.leadsOverTime.map((d) => ({
      ...d,
      date: format(new Date(d.date), 'MMM d'),
    }));
  }, [data]);

  if (loading || !data) {
    return (
      <div className="p-8 space-y-8 h-full overflow-hidden">
        <div className="h-10 w-64 bg-slate-100 dark:bg-white/[0.03] rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-50 dark:bg-white/[0.02] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[400px] bg-slate-50 dark:bg-white/[0.02] rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-6 space-y-6 overflow-auto h-full scrollbar-hide"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Signal Intelligence</h1>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-0.5 transition-colors">Advanced behavioral conversion metrics</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-50 dark:bg-white/[0.02] rounded-xl border border-slate-200 dark:border-white/[0.06]">
          {[7, 14, 30, 60].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                days === d
                  ? 'bg-white dark:bg-brand-600 text-brand-600 dark:text-white shadow-sm'
                  : 'text-slate-400 dark:text-gray-500 hover:text-slate-600 dark:hover:text-gray-300'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KPIBox
          label="Signal Stream"
          value={data.summary.recentEvents}
          subValue="+12.4%"
          isUp={true}
          icon={Activity}
          color="brand"
        />
        <KPIBox
          label="Intent Leads"
          value={data.summary.recentLeads}
          subValue="+5.2%"
          isUp={true}
          icon={Users}
          color="emerald"
        />
        <KPIBox
          label="Conversion"
          value={`${((data.summary.recentLeads / (data.summary.recentEvents || 1)) * 100).toFixed(1)}%`}
          subValue="-2.1%"
          isUp={false}
          icon={Target}
          color="purple"
        />
        <KPIBox
          label="Growth Index"
          value="8.4"
          subValue="Stable"
          isUp={true}
          icon={Rocket}
          color="amber"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Behavioral Activity */}
        <ChartCard 
          title="Behavioral Activity" 
          subtitle="Events vs Active Sessions"
          icon={Activity}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={visitsData}>
              <defs>
                <linearGradient id="eventGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="sessionGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="events" 
                name="Events" 
                stroke="#6366f1" 
                fill="url(#eventGrad)" 
                strokeWidth={2} 
                animationDuration={1000}
                activeDot={{ r: 5, strokeWidth: 0, fill: '#6366f1' }}
              />
              <Area 
                type="monotone" 
                dataKey="sessions" 
                name="Sessions" 
                stroke="#8b5cf6" 
                fill="url(#sessionGrad)" 
                strokeWidth={2} 
                animationDuration={1000}
                activeDot={{ r: 5, strokeWidth: 0, fill: '#8b5cf6' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Conversion Performance */}
        <ChartCard 
          title="Conversion Performance" 
          subtitle="Lead volume & Intent quality"
          icon={TrendingUp}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={leadsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
              <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis yAxisId="left" stroke="#94a3b8" tick={{ fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" tick={{ fontSize: 11, fontWeight: 500 }} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                yAxisId="left" 
                type="stepAfter" 
                dataKey="leads" 
                name="Leads" 
                stroke="#22c55e" 
                strokeWidth={3} 
                dot={false} 
                animationDuration={1000}
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="avgScore" 
                name="Avg Score" 
                stroke="#f59e0b" 
                strokeWidth={2} 
                dot={false} 
                strokeDasharray="6 6" 
                animationDuration={1200}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Intent Distribution */}
        <ChartCard 
          title="Intent Distribution" 
          subtitle="Signal weight across lead stages"
          icon={PieIcon}
        >
          <div className="flex h-full items-center">
            <div className="flex-1 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    dataKey="count"
                    nameKey="status"
                    paddingAngle={8}
                    animationDuration={1500}
                  >
                    {data.statusDistribution.map((entry) => (
                      <Cell 
                        key={entry.status} 
                        fill={STATUS_COLORS[entry.status] || '#6b7280'} 
                        strokeWidth={0}
                        className="hover:opacity-80 transition-opacity cursor-pointer"
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-3 pr-4">
              {data.statusDistribution.map((s) => (
                <div key={s.status} className="flex items-center justify-between group cursor-default">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.status] || '#6b7280' }} />
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{s.status}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white transition-colors">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        {/* Lead Density */}
        <ChartCard 
          title="Lead Density" 
          subtitle="Organization tracking frequency"
          icon={BarChart2}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.topCompanies} layout="vertical" margin={{ left: 20 }}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
              <XAxis type="number" hide />
              <YAxis 
                dataKey="company" 
                type="category" 
                stroke="#94a3b8" 
                tick={{ fontSize: 10, fontWeight: 600 }} 
                width={100} 
                axisLine={false} 
                tickLine={false} 
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="leads" 
                fill="url(#barGrad)"
                radius={[0, 4, 4, 0]}
                animationDuration={1000}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

      </div>
    </motion.div>
  );
}

function KPIBox({ label, value, subValue, isUp, icon: Icon, color = 'brand' }) {
  const colorMap = {
    brand: 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 border-brand-200 dark:border-brand-500/20',
    emerald: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20',
    red: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20',
    amber: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20',
    purple: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/20',
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 flex flex-col gap-4 relative overflow-hidden"
    >
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-gray-400 uppercase tracking-wider">{label}</p>
          <div className="mt-2">
            <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</p>
          </div>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${colorMap[color] || colorMap.brand}`}>
          <Icon size={18} />
        </div>
      </div>
      {subValue && (
        <div className={`flex items-center gap-1 text-xs font-medium ${isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
          {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          <span>{subValue}</span>
        </div>
      )}
    </motion.div>
  );
}

function ChartCard({ title, subtitle, icon: Icon, children }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card flex flex-col h-[400px] overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} className="text-slate-400 dark:text-gray-500" />}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 dark:text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="p-5 flex-1 overflow-hidden">
        {children}
      </div>
    </motion.div>
  );
}


