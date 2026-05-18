import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, Zap, Database, ShieldCheck, 
  RefreshCw, CheckCircle2, XCircle, AlertCircle 
} from 'lucide-react';
import { WebSocketContext } from '../contexts/WebSocketContext';
import api from '../api/axios';

const StatusIndicator = ({ label, status, icon: Icon }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'online': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'warning': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'error': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    }
  };

  const getStatusDot = () => {
    switch (status) {
      case 'online': return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]';
      case 'warning': return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]';
      case 'error': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-all duration-300 ${getStatusColor()}`}>
      <Icon size={14} className={status === 'online' ? 'animate-pulse' : ''} />
      <span className="text-[11px] font-semibold uppercase tracking-wider">{label}</span>
      <div className={`w-1.5 h-1.5 rounded-full ${getStatusDot()} ml-1`} />
    </div>
  );
};

export default function SystemHealth() {
  const context = useContext(WebSocketContext);
  const connected = context?.connected || false;
  const [apiStatus, setApiStatus] = useState('loading');
  const [dbStatus, setDbStatus] = useState('loading');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkHealth = async () => {
    setIsRefreshing(true);
    try {
      const start = Date.now();
      const res = await api.get('/health');
      const latency = Date.now() - start;
      
      setApiStatus(latency > 1000 ? 'warning' : 'online');
      setDbStatus(res.data.status === 'ok' ? 'online' : 'error');
    } catch (err) {
      setApiStatus('error');
      setDbStatus('error');
    } finally {
      setTimeout(() => setIsRefreshing(false), 800);
    }
  };

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 30000); // Check every 30s
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.05] shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-brand-600 dark:text-brand-400" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest">System Health</h3>
        </div>
        <button 
          onClick={checkHealth}
          disabled={isRefreshing}
          className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-all ${isRefreshing ? 'animate-spin text-brand-500' : 'text-slate-400'}`}
        >
          <RefreshCw size={14} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2">
        <StatusIndicator 
          label="API Node" 
          status={apiStatus} 
          icon={Cpu} 
        />
        <StatusIndicator 
          label="WebSocket" 
          status={connected ? 'online' : 'error'} 
          icon={Zap} 
        />
        <StatusIndicator 
          label="Database" 
          status={dbStatus} 
          icon={Database} 
        />
      </div>

      <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-emerald-500/5 border border-slate-200 dark:border-emerald-500/10">
        <ShieldCheck size={12} className="text-emerald-500" />
        <span className="text-[10px] text-slate-500 dark:text-emerald-400/80 font-medium">GDPR-Ready Tracking Enabled</span>
      </div>
    </div>
  );
}

// Add Cpu icon import since I used it but forgot to add to lucide-react list
import { Cpu } from 'lucide-react';
