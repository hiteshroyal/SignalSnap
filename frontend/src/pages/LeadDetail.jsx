import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Eye, MousePointer, FileText, Mail, RefreshCw,
  Tag, Building2, Globe, MapPin, Calendar, Clock, Zap, Brain,
  TrendingUp, ChevronDown, ChevronUp, AlertCircle, Star, Phone, PhoneCall, MessageCircle,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import api from '../api/axios';
import ScoreBadge from '../components/ScoreBadge';
import { Skeleton, SkeletonText } from '../components/Skeleton';

const EVENT_ICONS = {
  PAGE_VIEW: Eye,
  BUTTON_CLICK: MousePointer,
  FORM_SUBMIT: FileText,
  EMAIL_CLICK: Mail,
  RETURN_VISIT: RefreshCw,
  PRICING_VIEW: Tag,
  DEMO_REQUEST: Star,
  CALL_INITIATED: Phone,
  WHATSAPP_SENT: MessageCircle,
};

const EVENT_COLORS = {
  PAGE_VIEW: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  BUTTON_CLICK: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  FORM_SUBMIT: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  EMAIL_CLICK: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  RETURN_VISIT: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  PRICING_VIEW: 'text-red-400 bg-red-500/10 border-red-500/20',
  DEMO_REQUEST: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
  CALL_INITIATED: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  WHATSAPP_SENT: 'text-green-400 bg-green-500/10 border-green-500/20',
};

const EVENT_LABELS = {
  PAGE_VIEW: 'Page View',
  BUTTON_CLICK: 'Button Click',
  FORM_SUBMIT: 'Form Submit',
  EMAIL_CLICK: 'Email Click',
  RETURN_VISIT: 'Return Visit',
  PRICING_VIEW: 'Pricing View',
  DEMO_REQUEST: 'Demo Request',
  CALL_INITIATED: 'Call Attempted',
  WHATSAPP_SENT: 'WhatsApp Sent',
};

// Group events by sessionId
function groupBySession(events) {
  const sessions = [];
  const seen = new Map();

  events.forEach((event) => {
    const sid = event.sessionId || 'unknown';
    if (!seen.has(sid)) {
      seen.set(sid, { sessionId: sid, events: [], startTime: event.timestamp });
      sessions.push(seen.get(sid));
    }
    seen.get(sid).events.push(event);
  });

  return sessions.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
}

function SessionGroup({ session, index }) {
  const [expanded, setExpanded] = useState(index === 0);
  const duration = session.events.length > 1
    ? Math.round((new Date(session.events[session.events.length - 1].timestamp) - new Date(session.events[0].timestamp)) / 60000)
    : 0;

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="w-8 h-8 rounded-full bg-brand-600/20 border border-brand-500/30 flex items-center justify-center text-xs font-bold text-brand-400">
          {index + 1}
        </div>
        <div className="flex-1 text-left transition-colors">
          <p className="text-sm font-medium text-slate-900 dark:text-white transition-colors">
            Session {index + 1}
            <span className="ml-2 text-xs text-slate-500 dark:text-gray-500 transition-colors">
              {format(new Date(session.startTime), 'MMM d, HH:mm')}
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">
            {session.events.length} events
            {duration > 0 && ` · ${duration} min`}
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-400 dark:text-gray-500 transition-colors" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400 dark:text-gray-500 transition-colors" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-2 border-t border-slate-100 dark:border-white/[0.05] transition-colors">
          {session.events.map((event, i) => {
            const Icon = EVENT_ICONS[event.type] || Eye;
            const colorClass = EVENT_COLORS[event.type] || 'text-slate-400 dark:text-gray-400 bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10';
            return (
              <div
                key={event.id || i}
                className="flex items-start gap-3 pt-3 animate-fadeSlideIn"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Timeline line */}
                <div className="flex flex-col items-center flex-shrink-0 mt-1">
                  <div className={`w-7 h-7 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors ${colorClass}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  {i < session.events.length - 1 && (
                    <div className="w-px h-4 bg-slate-200 dark:bg-white/10 mt-1 transition-colors" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pt-1 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-700 dark:text-gray-200 transition-colors">
                      {EVENT_LABELS[event.type] || event.type}
                    </p>
                    <span className="text-xs text-slate-400 dark:text-gray-600 flex-shrink-0 transition-colors">
                      {format(new Date(event.timestamp), 'HH:mm:ss')}
                    </span>
                  </div>
                  {event.url && (
                    <p className="text-xs text-slate-500 dark:text-gray-500 truncate mt-0.5 transition-colors">{event.url}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AiExplanationPanel({ aiExplanation }) {
  if (!aiExplanation) return null;

  const factors = Array.isArray(aiExplanation.factors) ? aiExplanation.factors : [];

  return (
    <div className="glass-card p-5 border-brand-200 dark:border-brand-500/20 ai-glow transition-colors">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-5 h-5 text-brand-600 dark:text-brand-400" />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white transition-colors">AI Insight</h3>
        <span className="ml-auto text-xs bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-500/20 transition-colors">
          AI Score: {aiExplanation.aiScore}/100
        </span>
      </div>

      <p className="text-sm text-slate-700 dark:text-gray-200 mb-4 leading-relaxed transition-colors">
        {aiExplanation.explanation || 'Analyzing behavioral signals...'}
      </p>

      {/* Score breakdown */}
      <div className="grid grid-cols-3 gap-2 mb-4 text-center transition-colors">
        <div className="bg-slate-50 dark:bg-white/[0.03] rounded-lg p-2 transition-colors">
          <p className="text-lg font-bold text-slate-900 dark:text-white transition-colors">{aiExplanation.ruleScore}</p>
          <p className="text-[10px] text-slate-500 dark:text-gray-500 transition-colors">Rules</p>
        </div>
        <div className="bg-slate-50 dark:bg-white/[0.03] rounded-lg p-2 transition-colors">
          <p className="text-lg font-bold text-brand-600 dark:text-brand-400 transition-colors">{aiExplanation.aiScore}</p>
          <p className="text-[10px] text-slate-500 dark:text-gray-500 transition-colors">AI</p>
        </div>
        <div className="bg-slate-50 dark:bg-white/[0.03] rounded-lg p-2 transition-colors">
          <p className="text-lg font-bold text-slate-900 dark:text-white transition-colors">{aiExplanation.finalScore}</p>
          <p className="text-[10px] text-slate-500 dark:text-gray-500 transition-colors">Final</p>
        </div>
      </div>

      {/* Feature metrics */}
      <div className="grid grid-cols-3 gap-2 text-center mb-4">
        {[
          { label: 'Page Views', value: aiExplanation.pageViews },
          { label: 'Clicks', value: aiExplanation.clicks },
          { label: 'Forms', value: aiExplanation.formSubmits },
          { label: 'Returns', value: aiExplanation.returnVisits },
          { label: 'Time (min)', value: aiExplanation.timeOnSiteMin?.toFixed(1) },
          { label: 'Days Active', value: aiExplanation.visitFreq },
        ].map((m) => (
          <div key={m.label} className="bg-slate-50 dark:bg-white/[0.02] rounded-lg p-2 transition-colors">
            <p className="text-sm font-semibold text-slate-900 dark:text-white transition-colors">{m.value ?? 0}</p>
            <p className="text-[10px] text-slate-500 dark:text-gray-500 transition-colors">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Factor pills */}
      {factors.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {factors.map((f, i) => (
            <span
              key={i}
              className={`text-xs px-2.5 py-1 rounded-full border ${
                f.impact === 'Very High'
                  ? 'bg-red-500/10 text-red-300 border-red-500/20'
                  : f.impact === 'High'
                  ? 'bg-orange-500/10 text-orange-300 border-orange-500/20'
                  : 'bg-gray-500/10 text-gray-300 border-gray-500/20'
              }`}
            >
              {f.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function CallRecommendationPanel({ lead, onCallLog }) {
  const [loadingAction, setLoadingAction] = useState(null); // 'call' or 'whatsapp'

  const { callRecommendation: recommendation, whatsappMessage, id: leadId, phone } = lead;

  if (!recommendation || recommendation.priority === 'LOW') return null;

  const handleCall = async () => {
    setLoadingAction('call');
    try {
      await api.post(`/api/leads/${leadId}/call`);
      if (onCallLog) onCallLog();
      window.location.href = `tel:${phone || '+1234567890'}`;
    } catch (err) {
      console.error('Call logging failed:', err);
    } finally {
      setTimeout(() => setLoadingAction(null), 2000);
    }
  };

  const handleWhatsApp = async () => {
    if (!phone) return;
    setLoadingAction('whatsapp');
    try {
      await api.post(`/api/leads/${leadId}/whatsapp`);
      if (onCallLog) onCallLog();
      const encodedMsg = encodeURIComponent(whatsappMessage);
      window.open(`https://wa.me/${phone.replace(/\D/g, '')}?text=${encodedMsg}`, '_blank');
    } catch (err) {
      console.error('WhatsApp logging failed:', err);
    } finally {
      setTimeout(() => setLoadingAction(null), 2000);
    }
  };

  return (
    <div className="glass-card p-5 border-emerald-200 dark:border-emerald-500/20 bg-emerald-500/[0.02] transition-colors">
      <div className="flex items-center gap-2 mb-4">
        <PhoneCall className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white transition-colors">Smart Outreach Suggestions</h3>
        <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
          recommendation.priority === 'HIGH' 
            ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20' 
            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
        }`}>
          {recommendation.priority} Priority
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white transition-colors">{recommendation.recommendation}</p>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-1 transition-colors">
            Reason: <span className="font-medium">{recommendation.reason}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCall}
            disabled={!!loadingAction}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              loadingAction === 'call'
                ? 'bg-slate-100 dark:bg-white/5 text-slate-400' 
                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 shadow-lg'
            }`}
          >
            <Phone size={14} className={loadingAction === 'call' ? 'animate-pulse' : ''} />
            {loadingAction === 'call' ? 'Calling...' : 'Call'}
          </button>
          
          <div className="relative group/wa">
            <button
              onClick={handleWhatsApp}
              disabled={!!loadingAction || !phone}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                loadingAction === 'whatsapp'
                  ? 'bg-slate-100 dark:bg-white/5 text-slate-400' 
                  : !phone
                  ? 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed opacity-50'
                  : 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-500/20'
              }`}
            >
              <MessageCircle size={14} className={loadingAction === 'whatsapp' ? 'animate-pulse' : ''} />
              {loadingAction === 'whatsapp' ? 'Sending...' : 'WhatsApp'}
            </button>
            {!phone && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-[10px] rounded opacity-0 group-hover/wa:opacity-100 pointer-events-none transition-opacity whitespace-nowrap">
                Phone number not available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [breakdown, setBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLead = async () => {
    try {
      setLoading(true);
      const [leadRes, breakdownRes] = await Promise.all([
        api.get(`/api/leads/${id}`),
        api.get(`/api/leads/${id}/breakdown`).catch(() => ({ data: { breakdown: [], aiExplanation: null } })),
      ]);
      setLead(leadRes.data);
      setBreakdown(breakdownRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load lead');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLead();
  }, [id]);

  if (loading) {
    return (
      <div className="h-full overflow-auto p-6 space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-3">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
          <p className="text-gray-300">{error}</p>
          <button onClick={() => navigate('/leads')} className="btn-secondary">
            Back to Leads
          </button>
        </div>
      </div>
    );
  }

  if (!lead) return null;

  const enrichment = lead.enrichmentResult;
  const assignment = lead.assignment;
  const sessions = groupBySession(lead.signalEvents || []);
  const aiExplanation = lead.aiScoreExplanation || breakdown?.aiExplanation;

  return (
    <div className="h-full overflow-auto p-6 page-enter">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-white/[0.06] rounded-xl transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <div className="flex-1 transition-colors">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white transition-colors">
            {lead.name || lead.email || 'Anonymous Visitor'}
          </h1>
          {lead.email && lead.name && (
            <p className="text-sm text-slate-500 dark:text-gray-400 transition-colors">{lead.email}</p>
          )}
        </div>
        <ScoreBadge score={lead.score} variant="circle" size="lg" />
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-4">
          {/* Identity */}
          <div className="glass-card p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Identity</h3>
            <div className="space-y-3">
              {[
                { icon: Building2, label: 'Company', value: enrichment?.company },
                { icon: Globe, label: 'Domain', value: enrichment?.domain },
                { icon: Tag, label: 'Industry', value: enrichment?.industry },
                { icon: MapPin, label: 'Location', value: enrichment?.location },
                { icon: Calendar, label: 'First Seen', value: lead.createdAt ? formatDistanceToNow(new Date(lead.createdAt), { addSuffix: true }) : null },
              ].map(({ icon: Icon, label, value }) =>
                value ? (
                  <div key={label} className="flex items-center gap-3 transition-colors">
                    <Icon className="w-4 h-4 text-slate-400 dark:text-gray-600 flex-shrink-0 transition-colors" />
                    <div>
                      <p className="text-[10px] text-slate-500 dark:text-gray-500 transition-colors">{label}</p>
                      <p className="text-sm text-slate-700 dark:text-gray-200 transition-colors">{value}</p>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </div>

          {/* Status */}
          <div className="glass-card p-5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Status</h3>
            <div className={`inline-flex px-3 py-1.5 rounded-full text-sm font-medium status-${lead.status}`}>
              {lead.status}
            </div>
            {assignment && (
              <div className="mt-3 text-sm">
                <p className="text-gray-500 text-xs mb-1">Assigned to</p>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-brand-600/30 flex items-center justify-center text-xs text-brand-300">
                    {assignment.user?.name?.[0] || '?'}
                  </div>
                  <span className="text-gray-200">{assignment.user?.name}</span>
                </div>
              </div>
            )}
          </div>

          {/* Score Breakdown */}
          {breakdown?.breakdown?.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5" />
                Score Breakdown
              </h3>
              <div className="space-y-3">
                {breakdown.breakdown.map((item) => (
                  <div key={item.rule} className="transition-colors">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500 dark:text-gray-400 transition-colors">{item.rule}</span>
                      <span className="text-slate-900 dark:text-white font-medium transition-colors">{item.earned} pts</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden transition-colors">
                      <div
                        className="h-full bg-gradient-to-r from-brand-500 to-purple-500 dark:from-brand-600 dark:to-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${(item.earned / 100) * 100}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-gray-600 mt-0.5 transition-colors">{item.occurrences}× occurrences</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right columns (2/3) */}
        <div className="col-span-2 space-y-4">
          {/* Call + WhatsApp Recommendation */}
          <CallRecommendationPanel 
            lead={lead}
            onCallLog={fetchLead}
          />

          {/* AI Explanation */}
          {aiExplanation && <AiExplanationPanel aiExplanation={aiExplanation} />}

          {/* Session Timeline */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2 transition-colors">
              <Clock className="w-4 h-4 text-slate-500 dark:text-gray-500 transition-colors" />
              Activity Timeline
              <span className="text-xs text-slate-500 dark:text-gray-500 font-normal ml-1 transition-colors">
                ({lead.signalEvents?.length || 0} events across {sessions.length} session{sessions.length !== 1 ? 's' : ''})
              </span>
            </h3>

            {sessions.length === 0 ? (
              <div className="glass-card p-8 text-center text-slate-500 dark:text-gray-500 transition-colors">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p>No events recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session, i) => (
                  <SessionGroup key={session.sessionId} session={session} index={i} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
