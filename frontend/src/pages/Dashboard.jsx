import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Flame, Activity, TrendingUp, ArrowRight, Clock, Phone, MessageCircle } from 'lucide-react';
import MetricCard from '../components/MetricCard';
import ScoreBadge from '../components/ScoreBadge';
import LivePulse from '../components/LivePulse';
import { useWebSocket } from '../contexts/WebSocketContext';
import Onboarding from '../components/Onboarding';
import api from '../api/axios';
import { formatDistanceToNow } from 'date-fns';

export default function Dashboard() {
  const { events, subscribe } = useWebSocket();
  const [stats, setStats] = useState(null);
  const [hotLeads, setHotLeads] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, leadsRes] = await Promise.all([
        api.get('/api/leads/stats/summary'),
        api.get('/api/leads?status=HOT&sort=score&order=desc&limit=5'),
      ]);
      setStats(statsRes.data);
      setHotLeads(leadsRes.data.leads);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Subscribe to real-time updates
  useEffect(() => {
    const unsub = subscribe('lead_update', () => {
      fetchData();
    });
    return unsub;
  }, [subscribe, fetchData]);

  // Build recent activity from WS events
  useEffect(() => {
    setRecentActivity((events || []).slice(0, 8));
  }, [events]);

  const getEventLabel = (type) => {
    const labels = {
      new_event: '📡 New Signal',
      lead_update: '👤 Lead Updated',
      score_change: '📊 Score Changed',
      lead_enriched: '🔍 Lead Enriched',
      lead_assigned: '📤 Lead Assigned',
    };
    return labels[type] || type;
  };

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      {/* Header */}
      <div className="flex items-center justify-between transition-colors">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Command Center</h1>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-0.5 transition-colors">Real-time lead intelligence overview</p>
        </div>
        <LivePulse label="LIVE" />
      </div>

      {/* Onboarding or Dashboard */}
      {!loading && stats?.total === 0 ? (
        <Onboarding organization={user?.organization} />
      ) : (
        <>
          {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Visitors"
          value={loading ? '—' : stats?.total?.toLocaleString() || '0'}
          subtitle="All tracked leads"
          icon={Users}
          color="brand"
          loading={loading}
        />
        <MetricCard
          title="Hot Leads"
          value={loading ? '—' : stats?.hot || '0'}
          subtitle="Score ≥ 80 · Ready to route"
          icon={Flame}
          color="red"
          loading={loading}
        />
        <MetricCard
          title="Active Sessions"
          value={loading ? '—' : stats?.active || '0'}
          subtitle="Currently engaged"
          icon={Activity}
          color="emerald"
          loading={loading}
        />
        <MetricCard
          title="Avg Intent Score"
          value={loading ? '—' : stats?.avgScore || '0'}
          subtitle="Across all leads"
          icon={TrendingUp}
          color="purple"
          loading={loading}
        />
      </div>
      
      {/* Top Outreach Quick Action */}
      {!loading && hotLeads.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {hotLeads.slice(0, 3).map((lead) => (
            <div key={lead.id} className="glass-card p-4 border-emerald-500/20 bg-emerald-500/[0.02] flex items-center justify-between group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-white flex items-center justify-center text-white dark:text-slate-900">
                  <Activity size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white transition-colors">{lead.name || lead.email?.split('@')[0] || 'Anonymous'}</p>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">High Intent • {lead.score} pts</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `tel:${lead.phone || '+1234567890'}`;
                    api.post(`/api/leads/${lead.id}/call`);
                  }}
                  className="p-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl shadow-lg transition-all active:scale-95"
                  title="Call Lead"
                >
                  <Phone size={14} fill="currentColor" />
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    if (!lead.phone) return;
                    const msg = `Hi ${lead.name || 'there'}, saw your interest in our platform — let me know if you need assistance.`;
                    window.open(`https://wa.me/${lead.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
                    api.post(`/api/leads/${lead.id}/whatsapp`);
                  }}
                  disabled={!lead.phone}
                  className={`p-2.5 rounded-xl shadow-lg transition-all active:scale-95 ${
                    lead.phone 
                      ? 'bg-green-600 hover:bg-green-500 text-white shadow-green-500/20' 
                      : 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed opacity-50'
                  }`}
                  title={lead.phone ? "WhatsApp Message" : "Phone number not available"}
                >
                  <MessageCircle size={14} fill="currentColor" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main content grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Hot Leads Table */}
        <div className="xl:col-span-2 glass-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.06] transition-colors">
            <div className="flex items-center gap-2">
              <Flame size={16} className="text-red-500 dark:text-red-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white transition-colors">Hot Leads</h3>
              {stats?.hot > 0 && (
                <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full border border-red-500/20">
                  {stats.hot}
                </span>
              )}
            </div>
            <Link to="/leads" className="text-xs text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 transition-colors">
              View all <ArrowRight size={12} />
            </Link>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 dark:bg-white/[0.03] rounded-xl animate-pulse transition-colors" />
              ))}
            </div>
          ) : hotLeads.length === 0 ? (
            <div className="p-10 text-center transition-colors">
              <Flame size={32} className="mx-auto text-slate-400 dark:text-gray-600 mb-2 transition-colors" />
              <p className="text-sm text-slate-500 dark:text-gray-500 transition-colors">No hot leads yet</p>
              <p className="text-xs text-slate-400 dark:text-gray-600 mt-1 transition-colors">Leads scoring ≥80 will appear here</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Company</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(hotLeads || []).map((lead) => (
                  <tr key={lead.id} className="cursor-pointer" onClick={() => {}}>
                    <td>
                      <Link to={`/leads/${lead.id}`} className="hover:text-brand-600 dark:hover:text-brand-300 transition-colors">
                        <p className="font-medium text-slate-900 dark:text-white text-sm transition-colors">{lead.name || lead.email || 'Anonymous'}</p>
                        {lead.email && lead.name && (
                          <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{lead.email}</p>
                        )}
                      </Link>
                    </td>
                    <td>
                      <p className="text-sm text-slate-700 dark:text-gray-300 transition-colors">{lead.enrichmentResult?.company || '—'}</p>
                      <p className="text-xs text-slate-500 dark:text-gray-600 transition-colors">{lead.enrichmentResult?.industry}</p>
                    </td>
                    <td>
                      <ScoreBadge score={lead.score} showBar />
                    </td>
                    <td>
                      <span className={`text-xs px-2 py-1 rounded-lg status-${lead.status}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            window.location.href = `tel:${lead.phone || '+1234567890'}`;
                            api.post(`/api/leads/${lead.id}/call`);
                          }}
                          className="p-1.5 text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-colors"
                          title="Call Now"
                        >
                          <Phone size={13} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!lead.phone) return;
                            const msg = `Hi ${lead.name || 'there'}, saw your interest in our platform — let me know if you need assistance.`;
                            window.open(`https://wa.me/${lead.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
                            api.post(`/api/leads/${lead.id}/whatsapp`);
                          }}
                          disabled={!lead.phone}
                          className={`p-1.5 rounded-lg transition-colors ${
                            lead.phone 
                              ? 'text-green-600 hover:bg-green-500/10' 
                              : 'text-slate-300 dark:text-gray-700 cursor-not-allowed'
                          }`}
                          title="WhatsApp"
                        >
                          <MessageCircle size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.06] transition-colors">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-brand-600 dark:text-brand-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white transition-colors">Live Activity</h3>
            </div>
            <LivePulse size="sm" label="" />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/[0.04] max-h-80 overflow-y-auto transition-colors">
            {recentActivity.length === 0 ? (
              <div className="p-6 text-center">
                <Activity size={24} className="mx-auto text-slate-400 dark:text-gray-600 mb-2 transition-colors" />
                <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">Waiting for events...</p>
                <p className="text-[10px] text-slate-400 dark:text-gray-600 mt-1 transition-colors">Load snap.js on any page</p>
              </div>
            ) : (
              (recentActivity || []).map((event) => (
                <div key={event.id} className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors animate-slide-in">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="text-xs font-medium text-slate-700 dark:text-gray-200 transition-colors">{getEventLabel(event.type)}</p>
                      {event.data?.url && (
                        <p className="text-[10px] text-slate-500 dark:text-gray-500 truncate mt-0.5 transition-colors">{event.data.url}</p>
                      )}
                      {event.data?.email && (
                        <p className="text-[10px] text-brand-600 dark:text-brand-400 mt-0.5 transition-colors">{event.data.email}</p>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-gray-600 flex-shrink-0 transition-colors">
                      {event.ts ? formatDistanceToNow(new Date(event.ts), { addSuffix: true }) : '—'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-slate-200 dark:border-white/[0.04] transition-colors">
            <Link to="/live" className="text-xs text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 transition-colors">
              Open full live feed <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </>
  )}
</div>
  );
}
