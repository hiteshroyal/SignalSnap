import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronUp, ChevronDown, Users, ExternalLink, Phone, MessageCircle, Zap } from 'lucide-react';
import ScoreBadge from '../components/ScoreBadge';
import { useWebSocket } from '../contexts/WebSocketContext';
import api from '../api/axios';
import { formatDistanceToNow } from 'date-fns';

const STATUSES = ['ALL', 'HOT', 'ACTIVE', 'NEW', 'QUALIFIED', 'CONVERTED', 'COLD'];

export default function LeadInbox() {
  const { subscribe } = useWebSocket();
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    status: '',
    search: '',
    score_min: '',
    score_max: '',
  });
  const [sort, setSort] = useState({ field: 'score', order: 'desc' });
  const [priorityFirst, setPriorityFirst] = useState(true);
  const [page, setPage] = useState(1);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', page);
      params.set('limit', 20);
      params.set('sort', priorityFirst ? 'score' : sort.field);
      params.set('order', priorityFirst ? 'desc' : sort.order);
      if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
      if (filters.search) params.set('search', filters.search);
      if (filters.score_min) params.set('score_min', filters.score_min);
      if (filters.score_max) params.set('score_max', filters.score_max);

      const res = await api.get(`/api/leads?${params}`);
      setLeads(res.data.leads);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('Fetch leads error:', err);
    } finally {
      setLoading(false);
    }
  }, [page, sort, filters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Refresh on new leads via WebSocket
  useEffect(() => {
    const unsub = subscribe('lead_update', () => {
      if (page === 1) fetchLeads();
    });
    return unsub;
  }, [subscribe, fetchLeads, page]);

  const toggleSort = (field) => {
    setSort((s) => ({
      field,
      order: s.field === field && s.order === 'desc' ? 'asc' : 'desc',
    }));
    setPage(1);
  };

  const SortIcon = ({ field }) => {
    if (sort.field !== field) return <div className="w-4" />;
    return sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  return (
    <div className="p-6 h-full flex flex-col gap-5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Lead Inbox</h1>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-0.5 transition-colors">
            {pagination.total ? `${pagination.total.toLocaleString()} tracked leads` : 'All tracked visitors'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex-shrink-0 flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            id="leads-search"
            className="input-field pl-9 py-2"
            placeholder="Search by name, email, company..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s}
              id={`filter-status-${s.toLowerCase()}`}
              onClick={() => updateFilter('status', s === 'ALL' ? '' : s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                (s === 'ALL' && !filters.status) || filters.status === s
                  ? 'bg-brand-50 dark:bg-brand-600/30 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-500/40'
                  : 'text-slate-500 dark:text-gray-400 border-slate-200 dark:border-white/[0.06] hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Priority toggle */}
        <button
          onClick={() => setPriorityFirst(!priorityFirst)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
            priorityFirst 
              ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 shadow-sm' 
              : 'text-slate-400 dark:text-gray-500 border-slate-200 dark:border-white/[0.06] hover:border-slate-300'
          }`}
        >
          <Zap size={12} className={priorityFirst ? 'fill-emerald-500' : ''} />
          Priority First
        </button>

        {/* Score range */}
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-500" />
          <input
            className="input-field w-20 py-1.5 text-center text-sm"
            placeholder="Min"
            type="number"
            min="0"
            max="100"
            value={filters.score_min}
            onChange={(e) => updateFilter('score_min', e.target.value)}
          />
          <span className="text-slate-500 dark:text-gray-600 text-xs transition-colors">to</span>
          <input
            className="input-field w-20 py-1.5 text-center text-sm"
            placeholder="Max"
            type="number"
            min="0"
            max="100"
            value={filters.score_max}
            onChange={(e) => updateFilter('score_max', e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 glass-card overflow-hidden flex flex-col">
        <div className="overflow-auto flex-1">
          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-14 bg-slate-100 dark:bg-white/[0.03] rounded-xl animate-pulse transition-colors" />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <div className="p-16 text-center transition-colors">
              <div className="w-20 h-20 rounded-3xl bg-slate-50 dark:bg-white/[0.02] flex items-center justify-center mx-auto mb-6 border border-slate-200 dark:border-white/[0.05]">
                <Users size={40} className="text-slate-400 dark:text-gray-600 transition-colors" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 transition-colors">No leads found</h3>
              <p className="text-sm text-slate-500 dark:text-gray-500 max-w-md mx-auto mb-8 transition-colors">
                We couldn't find any visitors matching your current filters. If you haven't installed the tracking pixel yet, head over to settings.
              </p>
              <div className="flex items-center justify-center gap-3">
                <Link to="/settings" className="btn-primary px-6">Configure Pixel</Link>
                <Link to="/docs" className="btn-secondary px-6">View Guides</Link>
              </div>
            </div>
          ) : (
            <table className="data-table">
              <thead className="sticky top-0 bg-white dark:bg-[#0c0c1a] z-10 transition-colors duration-300">
                <tr>
                  <th>
                    <button className="flex items-center gap-1" onClick={() => toggleSort('createdAt')}>
                      Visitor <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th>Company</th>
                  <th>
                    <button className="flex items-center gap-1" onClick={() => toggleSort('score')}>
                      Score <SortIcon field="score" />
                    </button>
                  </th>
                  <th>Status</th>
                  <th>Events</th>
                  <th>Assigned To</th>
                  <th>
                    <button className="flex items-center gap-1" onClick={() => toggleSort('createdAt')}>
                      Added <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white transition-colors">
                          {lead.name || 'Anonymous'}
                        </p>
                        {lead.email && (
                          <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{lead.email}</p>
                        )}
                        {!lead.email && lead.ip && (
                          <p className="text-xs text-slate-400 dark:text-gray-600 font-mono transition-colors">{lead.ip}</p>
                        )}
                      </div>
                    </td>
                    <td>
                      <div>
                        <p className="text-sm text-slate-700 dark:text-gray-200 transition-colors">{lead.enrichmentResult?.company || '—'}</p>
                        {lead.enrichmentResult?.location && (
                          <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{lead.enrichmentResult.location}</p>
                        )}
                      </div>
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
                      <span className="text-xs bg-slate-100 dark:bg-white/[0.06] px-2 py-1 rounded-lg text-slate-600 dark:text-gray-300 transition-colors">
                        {lead._count?.signalEvents || 0}
                      </span>
                    </td>
                    <td>
                      {lead.assignment?.user ? (
                        <div className="flex items-center gap-1.5 transition-colors">
                          <div className="w-5 h-5 rounded-full bg-brand-100 dark:bg-brand-600/40 flex items-center justify-center text-[10px] text-brand-600 dark:text-brand-300 font-bold transition-colors">
                            {lead.assignment.user.name?.[0]}
                          </div>
                          <span className="text-xs text-slate-700 dark:text-gray-300 transition-colors">{lead.assignment.user.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-gray-600 transition-colors">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">
                        {formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true })}
                      </p>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {(lead.status === 'HOT' || lead.status === 'ACTIVE') && (
                          <>
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                window.location.href = `tel:${lead.phone || '+1234567890'}`;
                                api.post(`/api/leads/${lead.id}/call`);
                              }}
                              className="p-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-80 rounded-lg transition-colors"
                              title="Call Now"
                            >
                              <Phone size={14} />
                            </button>
                            <div className="relative group/wa">
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (!lead.phone) return;
                                  const msg = `Hi ${lead.name || 'there'}, saw your interest in our platform — let me know if you need assistance.`;
                                  window.open(`https://wa.me/${lead.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
                                  api.post(`/api/leads/${lead.id}/whatsapp`);
                                }}
                                disabled={!lead.phone}
                                className={`p-2 rounded-lg transition-colors ${
                                  lead.phone 
                                    ? 'bg-green-600 hover:bg-green-500 text-white shadow-sm' 
                                    : 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed opacity-50'
                                }`}
                                title={lead.phone ? "WhatsApp Message" : "Phone number not available"}
                              >
                                <MessageCircle size={14} />
                              </button>
                            </div>
                          </>
                        )}
                        <Link
                          to={`/leads/${lead.id}`}
                          className="btn-ghost text-xs flex items-center gap-1"
                        >
                          View <ExternalLink size={11} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-white/[0.06] flex-shrink-0 transition-colors">
            <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
