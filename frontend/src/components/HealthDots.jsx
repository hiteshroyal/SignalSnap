import React, { useState, useEffect, useRef, useContext } from 'react';
import { WebSocketContext } from '../contexts/WebSocketContext';
import api from '../api/axios';
import { Cpu, Zap, Database } from 'lucide-react';

export default function HealthDots() {
  // Defensive: useContext instead of useWebSocket to avoid throwing outside provider
  const wsCtx = useContext(WebSocketContext);
  const connected = wsCtx?.connected ?? false;

  const [apiStatus, setApiStatus] = useState('loading');
  const [dbStatus, setDbStatus] = useState('loading');
  // Guard ref to prevent double-fetch in React StrictMode
  const fetchedRef = useRef(false);

  const checkHealth = async () => {
    try {
      const res = await api.get('/health');
      setApiStatus('online');
      setDbStatus(res.data?.database === 'connected' ? 'online' : 'error');
    } catch {
      setApiStatus('error');
      setDbStatus('error');
    }
  };

  useEffect(() => {
    // Prevent firing twice in React StrictMode (double-invoke in dev)
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => clearInterval(timer);
  }, []);

  // Reusable status dot pill
  const Dot = ({ label, status, Icon }) => {
    const dotColor =
      status === 'online'  ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]' :
      status === 'error'   ? 'bg-red-500'   :
      status === 'warning' ? 'bg-amber-400' :
                             'bg-slate-400 animate-pulse';

    return (
      <div className="group relative flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-default select-none">
        {/* Status dot */}
        <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors ${dotColor}`} />

        {/* Icon + label — icon hidden on very small screens */}
        {Icon && <Icon size={11} className="hidden sm:block flex-shrink-0 text-slate-400 dark:text-gray-500" />}

        <span className="whitespace-nowrap overflow-hidden text-ellipsis text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
          {label}
          {/* Show status text on medium+ screens */}
          <span className="hidden md:inline text-slate-400 dark:text-gray-600 font-medium normal-case tracking-normal">
            {': '}{status}
          </span>
        </span>

        {/* Tooltip */}
        <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-slate-900 dark:bg-slate-800 text-white text-[10px] font-semibold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl">
          {label}: {status.toUpperCase()}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-800" />
        </div>
      </div>
    );
  };

  return (
    <div className="flex items-center gap-1 border-r border-slate-200 dark:border-white/[0.08] pr-3 mr-1">
      <Dot label="API" status={apiStatus} Icon={Cpu} />
      <Dot label="WS"  status={connected ? 'online' : 'error'} Icon={Zap} />
      <Dot label="DB"  status={dbStatus}  Icon={Database} />
    </div>
  );
}
