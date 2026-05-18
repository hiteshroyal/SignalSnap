import { useLocation } from 'react-router-dom';
import { Bell, LogOut, Search, Zap } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../contexts/AuthContext';
import { useWebSocket } from '../contexts/WebSocketContext';
import { useState } from 'react';
import HealthDots from './HealthDots';

const PAGE_TITLES = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Command Center' },
  '/live': { title: 'Live Feed', subtitle: 'Real-time signal stream' },
  '/leads': { title: 'Lead Inbox', subtitle: 'All tracked visitors' },
  '/analytics': { title: 'Analytics', subtitle: 'Performance insights' },
  '/admin': { title: 'Admin Panel', subtitle: 'Configuration & management' },
};

export default function Navbar({ onToggleConsole }) {
  const location = useLocation();
  const { logout, user } = useAuth();
  const { connected, events } = useWebSocket();
  const [showNotifications, setShowNotifications] = useState(false);

  const page = PAGE_TITLES[location.pathname] || { title: 'SignalSnap', subtitle: '' };
  const recentLeads = events.filter(
    (e) => e.type === 'lead_update' && e.data?.isNew && Date.now() - e.ts < 300000
  );

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-white/[0.06] bg-white/80 dark:bg-[#0c0c1a]/80 backdrop-blur-xl flex-shrink-0 transition-colors duration-300">
      {/* Page Title */}
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white transition-colors">{page.title}</h2>
        <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{page.subtitle}</p>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        <HealthDots />
        
        <ThemeToggle />

        {/* Console Toggle */}
        <button
          onClick={onToggleConsole}
          className="p-2 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-brand-500/5 transition-all hover:scale-110 active:scale-95 group"
          title="Developer Console"
        >
          <Zap size={18} className="group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] transition-all" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            id="notifications-btn"
            onClick={() => setShowNotifications((v) => !v)}
            className="btn-ghost relative"
          >
            <Bell size={18} />
            {recentLeads.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold">
                {recentLeads.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-10 w-80 glass-card z-50 p-4 animate-slide-in">
              <p className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Recent Activity</p>
              {recentLeads.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-gray-500">No recent notifications</p>
              ) : (
                recentLeads.slice(0, 5).map((e) => (
                  <div key={e.id} className="py-2 border-b border-slate-100 dark:border-white/[0.04] last:border-0 transition-colors">
                    <p className="text-xs text-slate-700 dark:text-gray-300">
                      New lead: <span className="text-slate-900 dark:text-white font-medium">{e.data?.email || 'Anonymous'}</span>
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-gray-600 mt-0.5">Score: {e.data?.score}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          id="logout-btn"
          onClick={logout}
          className="btn-ghost text-slate-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
