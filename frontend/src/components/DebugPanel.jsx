import React, { useEffect, useContext, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Terminal, X, Activity, Zap, Cpu, ShieldCheck
} from 'lucide-react';
import { WebSocketContext } from '../contexts/WebSocketContext';

export default function DebugPanel({ isOpen, onClose }) {
  const context = useContext(WebSocketContext);
  const events = context?.events || [];
  const connected = context?.connected || false;
  const prevEventCount = useRef(events.length);
  const [logs, setLogs] = React.useState([]);

  useEffect(() => {
    if (events.length > prevEventCount.current) {
      const latest = events[0];
      setLogs(prev => [
        { id: Date.now(), type: latest.type || 'ws', msg: `Event: ${latest.type}`, ts: new Date().toLocaleTimeString() },
        ...prev.slice(0, 49)
      ]);
    }
    prevEventCount.current = events.length;
  }, [events]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/10 dark:bg-black/30 backdrop-blur-[2px]"
          />
          
          {/* Right Drawer Panel */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 w-[380px] z-[100] bg-white/90 dark:bg-[#0c0c1a]/95 backdrop-blur-2xl border-l border-slate-200 dark:border-white/10 shadow-[-10px_0_40px_rgba(0,0,0,0.1)] flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-500">
                  <Terminal size={18} />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-[0.2em]">Developer Console</h3>
                  <p className="text-[10px] text-slate-500 dark:text-gray-500 font-bold uppercase tracking-widest mt-0.5 flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    {connected ? 'System Connected' : 'System Offline'}
                  </p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Stats Overview */}
            <div className="p-6 grid grid-cols-2 gap-3 bg-slate-50/50 dark:bg-white/[0.01]">
              <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-white dark:bg-[#1a1a2e]/50">
                <p className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Total Signals</p>
                <p className="text-xl font-mono font-black text-slate-900 dark:text-white">{events.length}</p>
              </div>
              <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-white dark:bg-[#1a1a2e]/50">
                <p className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Latency</p>
                <p className="text-xl font-mono font-black text-emerald-500">24ms</p>
              </div>
            </div>

            {/* Logs Area */}
            <div className="flex-1 overflow-hidden flex flex-col p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black text-slate-400 dark:text-gray-500 uppercase tracking-widest">Real-time Activity</span>
                <span className="text-[10px] font-mono text-brand-500">Listening...</span>
              </div>
              <div className="flex-1 overflow-auto space-y-3 font-mono text-[10px] pr-2 scrollbar-thin">
                {logs.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-300 dark:text-gray-700 uppercase tracking-widest text-[9px] font-bold">
                    No active events
                  </div>
                ) : (
                  logs.map(log => (
                    <motion.div 
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={log.id} 
                      className="p-3 rounded-xl border border-slate-50 dark:border-white/[0.03] bg-slate-50/50 dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-brand-500 font-black">[{log.type}]</span>
                        <span className="text-[9px] text-slate-400">{log.ts}</span>
                      </div>
                      <p className="text-slate-600 dark:text-gray-400 break-all leading-relaxed">{log.msg}</p>
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center justify-between text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  <span className="text-[9px] font-black uppercase tracking-widest">Signal Engine v2.4.0</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap size={10} className={connected ? 'text-amber-400 fill-amber-400' : ''} />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Live</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
