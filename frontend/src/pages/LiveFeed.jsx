import { useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Radio, Trash2, ExternalLink } from 'lucide-react';
import LivePulse from '../components/LivePulse';
import { useWebSocket } from '../contexts/WebSocketContext';

const EVENT_CONFIG = {
  new_event: {
    label: 'New Signal',
    colorClass: 'bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-500/30 transition-colors',
    dotColor: 'bg-brand-600 dark:bg-brand-400',
    icon: '📡',
  },
  lead_update: {
    label: 'Lead Updated',
    colorClass: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 transition-colors',
    dotColor: 'bg-emerald-600 dark:bg-emerald-400',
    icon: '👤',
  },
  score_change: {
    label: 'Score Changed',
    colorClass: 'bg-amber-50 dark:bg-yellow-500/20 text-amber-700 dark:text-yellow-300 border-amber-200 dark:border-yellow-500/30 transition-colors',
    dotColor: 'bg-amber-600 dark:bg-yellow-400',
    icon: '📊',
  },
  lead_enriched: {
    label: 'Enriched',
    colorClass: 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 transition-colors',
    dotColor: 'bg-purple-600 dark:bg-purple-400',
    icon: '🔍',
  },
  lead_assigned: {
    label: 'Routed',
    colorClass: 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-500/30 transition-colors',
    dotColor: 'bg-orange-600 dark:bg-orange-400',
    icon: '📤',
  },
  system_connected: {
    label: 'System',
    colorClass: 'bg-slate-50 dark:bg-white/[0.05] text-slate-500 dark:text-gray-400 border-slate-200 dark:border-white/10 transition-colors',
    dotColor: 'bg-emerald-500',
    icon: '🔌',
  },
};

const EVENT_TYPE_CONFIG = {
  PAGE_VIEW: { label: 'Page View', color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
  PRICING_VIEW: { label: 'Pricing View', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
  BUTTON_CLICK: { label: 'Button Click', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
  FORM_SUBMIT: { label: 'Form Submit', color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
  EMAIL_CLICK: { label: 'Email Click', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
  RETURN_VISIT: { label: 'Return Visit', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
  DEMO_REQUEST: { label: 'Demo Request', color: 'text-pink-400', bg: 'bg-pink-500/10 border-pink-500/20' },
};

export default function LiveFeed() {
  const { events, connected, clearEvents } = useWebSocket();
  const feedRef = useRef(null);

  // Auto-scroll to top on new event
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [events.length]);

  const getEventType = (e) => {
    return e.data?.type;
  };

  return (
    <div className="p-6 h-full flex flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="transition-colors">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Live Signal Feed</h1>
            <LivePulse />
          </div>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-0.5 transition-colors">Real-time behavioral events as they happen</p>
        </div>

        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm border transition-colors ${
            connected
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
              : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
          }`}>
            <div className={`w-2 h-2 rounded-full transition-colors ${connected ? 'bg-emerald-600 dark:bg-emerald-400 animate-pulse' : 'bg-red-600 dark:bg-red-400'}`} />
            {connected ? `Connected · ${events.length} events` : 'Disconnected'}
          </div>

          {events.length > 0 && (
            <button onClick={clearEvents} className="btn-secondary flex items-center gap-2 text-sm">
              <Trash2 size={14} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex-shrink-0 grid grid-cols-5 gap-3">
        {Object.entries(EVENT_CONFIG).map(([key, config]) => {
          const count = events.filter((e) => e.type === key).length;
          return (
            <div key={key} className="glass-card px-4 py-3">
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-2 h-2 rounded-full transition-colors ${config.dotColor}`} />
                <p className="text-xs text-slate-500 dark:text-gray-400 transition-colors">{config.label}</p>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums transition-colors">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto space-y-2 pr-1">
        {!connected && events.length === 0 && (
          <div className="glass-card p-12 text-center transition-colors">
            <Radio size={40} className="mx-auto text-slate-400 dark:text-gray-600 mb-4 transition-colors" />
            <p className="text-slate-500 dark:text-gray-400 font-medium transition-colors">WebSocket disconnected</p>
            <p className="text-sm text-slate-400 dark:text-gray-600 mt-1 transition-colors">Reconnecting automatically...</p>
          </div>
        )}

        {connected && events.length === 0 && (
          <div className="glass-card p-12 text-center transition-colors">
            <div className="relative w-16 h-16 mx-auto mb-4">
              <div className="absolute inset-0 bg-brand-500/20 rounded-full animate-ping" />
              <div className="relative w-full h-full bg-brand-100 dark:bg-brand-500/30 rounded-full flex items-center justify-center transition-colors">
                <Radio size={24} className="text-brand-600 dark:text-brand-400 transition-colors" />
              </div>
            </div>
            <p className="text-slate-600 dark:text-gray-300 font-semibold transition-colors">Waiting for live signals...</p>
            <p className="text-sm text-slate-400 dark:text-gray-600 mt-1 transition-colors">
              Add <code className="text-brand-600 dark:text-brand-400 font-mono text-xs bg-brand-50 dark:bg-brand-500/10 px-1.5 py-0.5 rounded transition-colors">snap.js</code> to your website to start tracking
            </p>
          </div>
        )}

        {events.map((event) => {
          const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.new_event;
          const rawType = getEventType(event);
          const typeConfig = EVENT_TYPE_CONFIG[rawType];

          // Render system_connected as a simple status row
          if (event.type === 'system_connected') {
            return (
              <div key={event.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-500/5 border border-emerald-200/50 dark:border-emerald-500/10 animate-slide-in">
                <span className="text-base">{config.icon}</span>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex-1">{event.data?.message || 'WebSocket connected'}</p>
                <p className="text-[10px] text-slate-400 dark:text-gray-600">{formatDistanceToNow(new Date(event.ts), { addSuffix: true })}</p>
              </div>
            );
          }

          return (
            <div key={event.id} className="glass-card px-5 py-4 flex items-start gap-4 animate-slide-in">
              {/* Event type indicator */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0 ${config.colorClass} border`}>
                {config.icon}
              </div>

              {/* Main content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${config.colorClass}`}>
                    {config.label}
                  </span>

                  {rawType && typeConfig && (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${typeConfig.bg} ${typeConfig.color}`}>
                      {typeConfig.label}
                    </span>
                  )}

                  {event.data?.isNew && (
                    <span className="text-xs bg-brand-100 dark:bg-brand-600/20 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-500/30 transition-colors">
                      New Lead
                    </span>
                  )}

                  {event.data?.score !== undefined && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      event.data.score >= 80 ? 'bg-red-500/20 text-red-300' :
                      event.data.score >= 50 ? 'bg-amber-500/20 text-amber-300' :
                      'bg-blue-500/20 text-blue-300'
                    }`}>
                      Score: {event.data.score}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 transition-colors">
                  {event.data?.url && (
                    <p className="text-xs text-slate-500 dark:text-gray-400 truncate max-w-xs transition-colors">
                      <span className="text-slate-400 dark:text-gray-600 transition-colors">url:</span> {event.data.url}
                    </p>
                  )}
                  {event.data?.ip && (
                    <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">
                      <span className="text-slate-400 dark:text-gray-600 transition-colors">ip:</span> {event.data.ip}
                    </p>
                  )}
                  {event.data?.email && (
                    <p className="text-xs text-brand-600 dark:text-brand-400 transition-colors">
                      {event.data.email}
                    </p>
                  )}
                  {event.data?.company && (
                    <p className="text-xs text-slate-600 dark:text-gray-300 transition-colors">
                      <span className="text-slate-400 dark:text-gray-600 transition-colors">co:</span> {event.data.company}
                    </p>
                  )}
                  {event.data?.assignedTo?.name && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 transition-colors">
                      → {event.data.assignedTo.name}
                    </p>
                  )}
                </div>
              </div>

              {/* Timestamp */}
              <div className="flex-shrink-0 flex flex-col items-end gap-1 transition-colors">
                <p className="text-[11px] text-slate-400 dark:text-gray-500 transition-colors">
                  {formatDistanceToNow(new Date(event.ts), { addSuffix: true })}
                </p>
                {event.data?.leadId && (
                  <a
                    href={`/leads/${event.data.leadId}`}
                    className="text-[10px] text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 transition-colors"
                  >
                    View <ExternalLink size={10} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
