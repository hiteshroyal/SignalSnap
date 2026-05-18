import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Zap, Users, BarChart2, Settings,
  Radio, Signal, SettingsIcon, CreditCard
} from 'lucide-react';
import { useWebSocket } from '../contexts/WebSocketContext';
import { useAuth } from '../contexts/AuthContext';
import SignalLogo from './SignalLogo';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live', label: 'Live Feed', icon: Radio, badge: 'live' },
  { to: '/leads', label: 'Lead Inbox', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart2 },
];

const adminNavItems = [
  { to: '/admin', label: 'Admin Panel', icon: Settings },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function Sidebar() {
  const { connected, events } = useWebSocket();
  const { user } = useAuth();

  const recentCount = (events || []).filter((e) => Date.now() - e.ts < 60000).length;
  const plan = user?.organization?.plan || null;

  return (
    <aside className="w-64 flex-shrink-0 h-screen flex flex-col bg-white dark:bg-[#0c0c1a] border-r border-slate-200 dark:border-white/[0.06] transition-colors duration-300">
      {/* Brand Header */}
      <div className="px-6 py-6 border-b border-slate-200 dark:border-white/[0.06]">
        <SignalLogo size={32} draggable={true} showText={true} />
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
        {/* Main Section */}
        <section>
          <p className="text-[10px] font-bold text-slate-400 dark:text-gray-600 uppercase tracking-[0.2em] px-3 mb-4">
            Main
          </p>
          <div className="space-y-1">
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-brand-50 dark:bg-brand-600/10 text-brand-600 dark:text-brand-400 shadow-sm shadow-brand-500/5' 
                    : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.03]'}
                `}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={18} className={`transition-colors ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-gray-300'}`} />
                    <span className="flex-1">{label}</span>
                    {badge === 'live' && connected && (
                      <div className="flex items-center gap-1.5 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Live</span>
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </section>

        {/* Management Section */}
        {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
          <section>
            <p className="text-[10px] font-bold text-slate-400 dark:text-gray-600 uppercase tracking-[0.2em] px-3 mb-4">
              Management
            </p>
            <div className="space-y-1">
              {adminNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                    ${isActive 
                      ? 'bg-brand-50 dark:bg-brand-600/10 text-brand-600 dark:text-brand-400 shadow-sm shadow-brand-500/5' 
                      : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.03]'}
                  `}
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={18} className={`transition-colors ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-gray-300'}`} />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* User & Billing Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
        {plan && (
          <div className={`mb-4 flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
            plan === 'PRO'
              ? 'bg-brand-500/5 text-brand-600 dark:text-brand-400 border-brand-500/20'
              : 'bg-slate-100 dark:bg-white/[0.04] text-slate-500 dark:text-gray-500 border-slate-200 dark:border-white/[0.08]'
          }`}>
            <div className="flex items-center gap-2">
              <CreditCard size={14} />
              {plan}
            </div>
            {plan === 'FREE' && (
              <NavLink to="/settings" className="text-brand-600 hover:underline">Upgrade</NavLink>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 px-3 py-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-brand-500/20 flex-shrink-0">
            {user?.name?.[0] || user?.email?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate uppercase tracking-tight">{user?.name || 'User'}</p>
            <p className="text-[10px] text-slate-500 dark:text-gray-500 font-medium">{user?.role}</p>
          </div>
          <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`} />
        </div>
      </div>
    </aside>
  );
}
