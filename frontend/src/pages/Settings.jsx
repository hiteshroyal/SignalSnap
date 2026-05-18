import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon, Key, Code2, Bell, CreditCard,
  Copy, Check, RefreshCw, ToggleLeft, ToggleRight, Zap,
  ChevronRight, Shield, AlertTriangle, ExternalLink
} from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { Skeleton } from '../components/Skeleton';
import { Lock } from 'lucide-react';

const TABS = [
  { id: 'pixel', label: 'Pixel Setup', icon: Code2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'scoring', label: 'AI Scoring', icon: Zap },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'security', label: 'Security', icon: Shield },
];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-600 dark:text-gray-300 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 group"
    >
      {checked
        ? <ToggleRight className="w-6 h-6 text-brand-600 dark:text-brand-400 transition-colors" />
        : <ToggleLeft className="w-6 h-6 text-slate-400 dark:text-gray-600 transition-colors" />
      }
      <span className={`text-sm transition-colors ${checked ? 'text-slate-800 dark:text-gray-200' : 'text-slate-500 dark:text-gray-500'}`}>{label}</span>
    </button>
  );
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('pixel');
  const [data, setData] = useState(null);
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [form, setForm] = useState({});
  const toast = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchData();
    fetchBilling();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/settings');
      setData(res.data);
      setForm({
        slackWebhookUrl: res.data.settings?.slackWebhookUrl || '',
        slackEnabled: res.data.settings?.slackEnabled || false,
        emailEnabled: res.data.settings?.emailEnabled ?? true,
        emailRecipients: res.data.settings?.emailRecipients || '',
        hotLeadThreshold: res.data.settings?.hotLeadThreshold ?? 75,
        aiScoringEnabled: res.data.settings?.aiScoringEnabled ?? true,
        aiScoringWeight: res.data.settings?.aiScoringWeight ?? 0.4,
      });
    } catch (err) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchBilling = async () => {
    try {
      const res = await api.get('/api/billing/status');
      setBilling(res.data);
    } catch (_) {}
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.put('/api/settings', form);
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleRotateKey = async () => {
    if (!window.confirm('Rotate API key? The old key will stop working immediately.')) return;
    try {
      setRotating(true);
      const res = await api.post('/api/settings/api-key/rotate');
      setData((prev) => ({
        ...prev,
        pixel: { ...prev.pixel, apiKey: res.data.apiKey, snippet: res.data.snippet },
      }));
      toast.success('API key rotated successfully');
    } catch (err) {
      toast.error('Failed to rotate API key');
    } finally {
      setRotating(false);
    }
  };

  const handleUpgrade = async (plan = 'PRO') => {
    try {
      const res = await api.post('/api/billing/checkout', { plan });
      if (res.data.url) {
        // Redirect to Stripe or mock success URL
        window.location.href = res.data.url;
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start checkout');
    }
  };

  const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <div className="h-full overflow-auto p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6 page-enter">
      {/* Header */}
      <div className="mb-8 transition-colors">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white flex items-center gap-3 transition-colors">
          <SettingsIcon className="w-6 h-6 text-brand-600 dark:text-brand-400 transition-colors" />
          Settings
        </h1>
        <p className="text-slate-500 dark:text-gray-400 mt-1 transition-colors">
          Manage your organization: <span className="text-brand-600 dark:text-brand-400 transition-colors">{data?.org?.name}</span>
        </p>
      </div>

      {/* Trust Badges */}
      <div className="flex items-center gap-4 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        {[
          { icon: Shield, label: 'GDPR & Privacy Ready', color: 'text-emerald-500 bg-emerald-500/5 border-emerald-500/10' },
          { icon: Lock, label: '256-bit Data Encryption', color: 'text-brand-500 bg-brand-500/5 border-brand-500/10' },
          { icon: Zap, label: 'Real-time Signal Node', color: 'text-amber-500 bg-amber-500/5 border-amber-500/10' },
        ].map((badge) => (
          <div key={badge.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all ${badge.color}`}>
            <badge.icon size={12} />
            {badge.label}
          </div>
        ))}
      </div>

      <div className="flex gap-6">
        {/* Tab sidebar */}
        <div className="w-48 flex-shrink-0 space-y-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-brand-50 dark:bg-brand-600/20 text-brand-700 dark:text-white border border-brand-200 dark:border-brand-500/20'
                    : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="flex-1 space-y-4 animate-scaleIn">

          {/* ── Pixel Setup ── */}
          {activeTab === 'pixel' && (
            <>
              <div className="glass-card p-6 transition-colors">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1 transition-colors">Tracking Pixel</h3>
                <p className="text-sm text-slate-500 dark:text-gray-400 mb-6 transition-colors">
                  Add this snippet to the <code className="text-brand-600 dark:text-brand-400 transition-colors">&lt;head&gt;</code> of every page you want to track.
                </p>

                <div className="space-y-4">
                  {/* API Key */}
                  <div>
                    <label className="text-xs text-slate-500 dark:text-gray-500 mb-2 block uppercase tracking-wider transition-colors">API Key</label>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 font-mono text-sm text-slate-700 dark:text-gray-300 bg-slate-50 dark:bg-black/30 px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 transition-colors">
                        {data?.pixel?.apiKey || 'No pixel configured'}
                      </div>
                      {data?.pixel?.apiKey && <CopyButton text={data.pixel.apiKey} />}
                      {user?.role === 'ADMIN' && (
                        <button
                          onClick={handleRotateKey}
                          disabled={rotating}
                          className="btn-secondary flex items-center gap-2 text-sm"
                        >
                          <RefreshCw className={`w-4 h-4 ${rotating ? 'animate-spin' : ''}`} />
                          Rotate
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Snippet */}
                  <div>
                    <div className="flex items-center justify-between mb-2 transition-colors">
                      <label className="text-xs text-slate-500 dark:text-gray-500 uppercase tracking-wider transition-colors">Installation Snippet</label>
                      {data?.pixel?.snippet && <CopyButton text={data.pixel.snippet} />}
                    </div>
                    <pre className="bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl p-4 text-xs text-emerald-600 dark:text-emerald-300 overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed transition-colors">
                      {data?.pixel?.snippet || 'No pixel configured'}
                    </pre>
                  </div>

                  {/* Domain */}
                  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-gray-400 bg-slate-50 dark:bg-white/[0.03] rounded-xl p-3 border border-slate-200 dark:border-white/[0.05] transition-colors">
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0 transition-colors" />
                    Tracking pixel domain: <span className="text-slate-900 dark:text-white transition-colors">{data?.pixel?.domain || 'any'}</span>
                  </div>
                </div>
              </div>

              {/* Demo page link */}
              <div className="glass-card p-4 flex items-center justify-between transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white transition-colors">Test the Pixel</p>
                  <p className="text-xs text-slate-500 dark:text-gray-400 transition-colors">Open demo.html to simulate tracking events</p>
                </div>
                <a
                  href="/demo.html"
                  target="_blank"
                  className="btn-secondary flex items-center gap-2 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Demo
                </a>
              </div>
            </>
          )}

          {/* ── Notifications ── */}
          {activeTab === 'notifications' && (
            <div className="glass-card p-6 space-y-6 transition-colors">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1 transition-colors">Notification Channels</h3>
                <p className="text-sm text-slate-500 dark:text-gray-400 transition-colors">Configure alerts when leads reach your hot lead threshold.</p>
              </div>

              {/* Hot lead threshold */}
              <div>
                <label className="text-sm text-slate-700 dark:text-gray-300 mb-3 block font-medium transition-colors">
                  Hot Lead Threshold: <span className="text-brand-600 dark:text-brand-400 font-bold transition-colors">{form.hotLeadThreshold}</span>
                </label>
                <input
                  type="range" min="50" max="95" step="5"
                  value={form.hotLeadThreshold}
                  onChange={(e) => updateForm('hotLeadThreshold', parseInt(e.target.value))}
                  className="w-full accent-brand-500"
                />
                <div className="flex justify-between text-xs text-slate-500 dark:text-gray-500 mt-1 transition-colors">
                  <span>50 (more alerts)</span>
                  <span>95 (fewer alerts)</span>
                </div>
              </div>

              {/* Email */}
              <div className="space-y-3 border-t border-slate-200 dark:border-white/[0.06] pt-6 transition-colors">
                <Toggle
                  checked={form.emailEnabled}
                  onChange={(v) => updateForm('emailEnabled', v)}
                  label="Email Notifications"
                />
                {form.emailEnabled && (
                  <div>
                    <label className="text-xs text-slate-500 dark:text-gray-500 mb-1 block transition-colors">Additional Recipients (comma-separated)</label>
                    <input
                      type="text"
                      value={form.emailRecipients}
                      onChange={(e) => updateForm('emailRecipients', e.target.value)}
                      placeholder="team@company.com, manager@company.com"
                      className="input-field"
                    />
                  </div>
                )}
              </div>

              {/* Slack */}
              <div className="space-y-3 border-t border-slate-200 dark:border-white/[0.06] pt-6 transition-colors">
                <Toggle
                  checked={form.slackEnabled}
                  onChange={(v) => updateForm('slackEnabled', v)}
                  label="Slack Notifications"
                />
                {form.slackEnabled && (
                  <div>
                    <label className="text-xs text-slate-500 dark:text-gray-500 mb-1 block transition-colors">Slack Webhook URL</label>
                    <input
                      type="url"
                      value={form.slackWebhookUrl}
                      onChange={(e) => updateForm('slackWebhookUrl', e.target.value)}
                      placeholder="https://hooks.slack.com/services/..."
                      className="input-field"
                    />
                  </div>
                )}
              </div>

              <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
                {saving ? 'Saving...' : 'Save Notification Settings'}
              </button>
            </div>
          )}

          {/* ── AI Scoring ── */}
          {activeTab === 'scoring' && (
            <div className="glass-card p-6 space-y-6 transition-colors">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-2 transition-colors">
                  <Zap className="w-5 h-5 text-brand-600 dark:text-brand-400 transition-colors" />
                  AI Scoring Engine
                </h3>
                <p className="text-sm text-slate-500 dark:text-gray-400 transition-colors">
                  The hybrid AI engine combines rule-based weights with a logistic regression heuristic.
                </p>
              </div>

              <Toggle
                checked={form.aiScoringEnabled}
                onChange={(v) => updateForm('aiScoringEnabled', v)}
                label="Enable AI-enhanced scoring"
              />

              {form.aiScoringEnabled && (
                <div>
                  <label className="text-sm text-slate-700 dark:text-gray-300 mb-3 block font-medium transition-colors">
                    AI Weight: <span className="text-brand-600 dark:text-brand-400 font-bold transition-colors">{Math.round(form.aiScoringWeight * 100)}%</span>
                    <span className="text-slate-500 dark:text-gray-500 text-xs ml-2 transition-colors">(Rules: {Math.round((1 - form.aiScoringWeight) * 100)}%)</span>
                  </label>
                  <input
                    type="range" min="0" max="0.8" step="0.05"
                    value={form.aiScoringWeight}
                    onChange={(e) => updateForm('aiScoringWeight', parseFloat(e.target.value))}
                    className="w-full accent-brand-500"
                  />
                  <div className="flex justify-between text-xs text-slate-500 dark:text-gray-500 mt-1 transition-colors">
                    <span>0% (rules only)</span>
                    <span>80% (AI heavy)</span>
                  </div>

                  {/* Feature explanation */}
                  <div className="mt-6 space-y-2">
                    <p className="text-xs text-slate-500 dark:text-gray-500 uppercase tracking-wider mb-3 transition-colors">AI Features Used</p>
                    {[
                      { label: 'Page Views', desc: 'Volume of pages visited', weight: '8%' },
                      { label: 'CTA Clicks', desc: 'Button and email link interactions', weight: '15%' },
                      { label: 'Form Submits', desc: 'Strongest conversion signal', weight: '35%' },
                      { label: 'Return Visits', desc: 'Loyalty and persistence', weight: '25%' },
                      { label: 'Time on Site', desc: 'Session depth (minutes)', weight: '10%' },
                      { label: 'Visit Frequency', desc: 'Unique day visits', weight: '7%' },
                    ].map((f) => (
                      <div key={f.label} className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-white/[0.04] transition-colors">
                        <div>
                          <span className="text-sm text-slate-700 dark:text-gray-200 transition-colors">{f.label}</span>
                          <span className="text-xs text-slate-500 dark:text-gray-500 ml-2 transition-colors">— {f.desc}</span>
                        </div>
                        <span className="text-xs text-brand-600 dark:text-brand-400 font-mono transition-colors">{f.weight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
                {saving ? 'Saving...' : 'Save Scoring Settings'}
              </button>
            </div>
          )}

          {/* ── Billing ── */}
          {activeTab === 'billing' && (
            <div className="space-y-4">
              <div className="glass-card p-6 transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1 transition-colors">Current Plan</h3>
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold mt-2 transition-colors ${
                      billing?.plan !== 'FREE'
                        ? 'bg-brand-50 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30'
                        : 'bg-slate-100 dark:bg-gray-500/20 text-slate-700 dark:text-gray-300 border border-slate-200 dark:border-gray-500/30'
                    }`}>
                      {billing?.plan === 'PRO' ? '⚡ Pro Plan' : billing?.plan === 'ENTERPRISE' ? '🏢 Enterprise Plan' : '🆓 Free Plan'}
                    </div>
                  </div>
                  {billing?.plan === 'FREE' && (
                    <button onClick={() => handleUpgrade('PRO')} className="btn-primary flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      Upgrade to Pro
                    </button>
                  )}
                </div>

                {/* Usage bar */}
                <div className="mt-6">
                  <div className="flex justify-between text-sm mb-2 transition-colors">
                    <span className="text-slate-500 dark:text-gray-400 transition-colors">Lead Usage</span>
                    <span className="text-slate-900 dark:text-white font-medium transition-colors">
                      {billing?.leadCount ?? 0}
                      {billing?.isUnlimited ? ' / ∞' : ` / ${billing?.leadLimit ?? 100}`}
                    </span>
                  </div>
                  {!billing?.isUnlimited && (
                    <div className="h-2 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden transition-colors">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          (billing?.usagePercent ?? 0) >= 90
                            ? 'bg-red-500'
                            : (billing?.usagePercent ?? 0) >= 70
                            ? 'bg-amber-500'
                            : 'bg-brand-500'
                        }`}
                        style={{ width: `${Math.min(billing?.usagePercent ?? 0, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="glass-card p-6 transition-colors">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 transition-colors">Choose a Plan</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { id: 'FREE', plan: 'Free', price: '$0/mo', features: ['100 leads/month', 'Basic analytics', 'Email notifications', 'Rule-based scoring'] },
                    { id: 'PRO', plan: 'Pro', price: '$49/mo', features: ['Unlimited leads', 'Advanced analytics', 'Slack + Email', 'AI-powered scoring', 'Priority support'] },
                    { id: 'ENTERPRISE', plan: 'Enterprise', price: '$199/mo', features: ['All Pro features', 'Custom integrations', 'API access', 'Dedicated manager', 'SLA guarantee'] },
                  ].map((p) => (
                    <div key={p.plan} className={`p-5 rounded-xl border flex flex-col transition-all ${
                      billing?.plan === p.id
                        ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/5 ring-1 ring-brand-500'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]'
                    }`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white transition-colors">{p.plan}</span>
                          <div className="text-brand-600 dark:text-brand-400 font-bold text-lg mt-1 transition-colors">{p.price}</div>
                        </div>
                        {billing?.plan === p.id && (
                          <span className="text-[10px] font-bold bg-brand-500 text-white px-2 py-0.5 rounded-full uppercase">Current</span>
                        )}
                      </div>
                      <ul className="space-y-2 mb-6 flex-1">
                        {p.features.map((f) => (
                          <li key={f} className="text-xs text-slate-500 dark:text-gray-400 flex items-center gap-2 transition-colors">
                            <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      <button
                        onClick={() => handleUpgrade(p.id)}
                        disabled={billing?.plan === p.id || p.id === 'FREE'}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all ${
                          billing?.plan === p.id
                            ? 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed'
                            : p.id === 'FREE'
                            ? 'bg-slate-100 dark:bg-white/5 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 shadow-lg'
                        }`}
                      >
                        {billing?.plan === p.id ? 'Current Plan' : p.id === 'FREE' ? 'Default Plan' : `Upgrade to ${p.plan}`}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Security ── */}
          {activeTab === 'security' && (
            <div className="glass-card p-6 space-y-4 transition-colors">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1 transition-colors">Security</h3>
              <p className="text-sm text-slate-500 dark:text-gray-400 mb-6 transition-colors">Authentication and access control settings.</p>
              {[
                { label: 'JWT Access Tokens', value: '15 minute expiry (short-lived)', ok: true },
                { label: 'Refresh Token Rotation', value: 'Enabled — tokens rotate on each use', ok: true },
                { label: 'Password Hashing', value: 'bcrypt (cost factor 12)', ok: true },
                { label: 'Rate Limiting', value: '500 req/15min (API), 200 req/min (pixel)', ok: true },
                { label: 'CORS', value: 'Configured per-environment', ok: true },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-3 border-b border-slate-200 dark:border-white/[0.04] transition-colors">
                  <span className="text-sm text-slate-700 dark:text-gray-300 transition-colors">{item.label}</span>
                  <span className={`text-xs px-2 py-1 rounded-full transition-colors ${item.ok ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300'}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
