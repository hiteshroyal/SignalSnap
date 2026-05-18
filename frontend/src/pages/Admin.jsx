import { useState, useEffect, useCallback } from 'react';
import { Settings, Users, Code2, Plus, Shield, UserCog, Trash2 } from 'lucide-react';
import ScoringRuleEditor from '../components/ScoringRuleEditor';
import api from '../api/axios';
import { formatDistanceToNow } from 'date-fns';

const TABS = [
  { id: 'rules', label: 'Scoring Rules', icon: Settings },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'pixels', label: 'Tracking Pixels', icon: Code2 },
];

export default function Admin() {
  const [tab, setTab] = useState('rules');
  const [rules, setRules] = useState([]);
  const [users, setUsers] = useState([]);
  const [pixels, setPixels] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesRes, usersRes, pixelsRes] = await Promise.all([
        api.get('/api/admin/scoring-rules'),
        api.get('/api/admin/users'),
        api.get('/api/admin/pixels'),
      ]);
      setRules(rulesRes.data);
      setUsers(usersRes.data);
      setPixels(pixelsRes.data);
    } catch (err) {
      console.error('Admin fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      {/* Header */}
      <div className="transition-colors">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white transition-colors">Admin Panel</h1>
        <p className="text-sm text-slate-500 dark:text-gray-400 mt-0.5 transition-colors">Configuration and system management</p>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-1 bg-slate-50 dark:bg-white/[0.03] p-1 rounded-xl w-fit border border-slate-200 dark:border-white/[0.06] transition-colors">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`admin-tab-${id}`}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-brand-50 dark:bg-brand-600/30 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30'
                : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-100 dark:bg-white/[0.04] rounded-2xl animate-pulse transition-colors" />
          ))}
        </div>
      ) : (
        <>
          {tab === 'rules' && <ScoringRuleEditor rules={rules} onUpdate={fetchData} />}
          {tab === 'users' && <UsersPanel users={users} onUpdate={fetchData} />}
          {tab === 'pixels' && <PixelsPanel pixels={pixels} onUpdate={fetchData} />}
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Users sub-panel
// ─────────────────────────────────────────────
function UsersPanel({ users, onUpdate }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'SDR' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    setSaving(true);
    setError('');
    try {
      await api.post('/api/admin/users', form);
      setShowForm(false);
      setForm({ email: '', password: '', name: '', role: 'SDR' });
      onUpdate?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const ROLE_STYLES = {
    ADMIN: 'bg-red-50 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30 transition-colors',
    MANAGER: 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 transition-colors',
    SDR: 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30 transition-colors',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between transition-colors">
        <p className="text-sm text-slate-500 dark:text-gray-400 transition-colors">{users.length} users registered</p>
        <button
          id="add-user-btn"
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={14} /> Add User
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
          {error}
        </div>
      )}

      {showForm && (
        <div className="glass-card p-5 border border-brand-200 dark:border-brand-500/30 transition-colors">
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-4 transition-colors">New User</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Name</label>
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Email</label>
              <input className="input-field" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@company.com" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Password</label>
              <input className="input-field" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 6 characters" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Role</label>
              <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="SDR">SDR</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={handleCreate} disabled={saving || !form.email || !form.name || !form.password} className="btn-primary text-sm">
              {saving ? 'Creating...' : 'Create User'}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {users.map((user) => (
          <div key={user.id} className="glass-card px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
              {user.name?.[0] || '?'}
            </div>
            <div className="flex-1 min-w-0 transition-colors">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-slate-900 dark:text-white transition-colors">{user.name}</p>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${ROLE_STYLES[user.role]}`}>
                  {user.role}
                </span>
                {!user.isActive && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-gray-500/20 text-slate-500 dark:text-gray-400 border border-slate-200 dark:border-gray-500/20 transition-colors">Inactive</span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{user.email}</p>
            </div>
            <div className="text-right transition-colors">
              <p className="text-xs text-slate-400 dark:text-gray-400 transition-colors">{user._count?.assignments || 0} assignments</p>
              <p className="text-xs text-slate-500 dark:text-gray-600 transition-colors">Joined {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tracking Pixels sub-panel
// ─────────────────────────────────────────────
function PixelsPanel({ pixels, onUpdate }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', domain: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState('');

  const handleCreate = async () => {
    setSaving(true);
    setError('');
    try {
      await api.post('/api/admin/pixels', form);
      setShowForm(false);
      setForm({ name: '', domain: '' });
      onUpdate?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create pixel');
    } finally {
      setSaving(false);
    }
  };

  const copySnippet = (apiKey) => {
    const snippet = `<script src="http://localhost:4000/snap.js" data-api-key="${apiKey}" async></script>`;
    navigator.clipboard?.writeText(snippet);
    setCopied(apiKey);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between transition-colors">
        <p className="text-sm text-slate-500 dark:text-gray-400 transition-colors">{pixels.length} tracking pixel(s)</p>
        <button
          id="add-pixel-btn"
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={14} /> New Pixel
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">{error}</div>
      )}

      {showForm && (
        <div className="glass-card p-5 border border-brand-200 dark:border-brand-500/30 transition-colors">
          <p className="text-sm font-semibold text-slate-900 dark:text-white mb-4 transition-colors">Create Tracking Pixel</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Name</label>
              <input className="input-field transition-colors" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Main Website" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-gray-400 mb-1 block transition-colors">Domain</label>
              <input className="input-field" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. mysite.com" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={handleCreate} disabled={saving || !form.name || !form.domain} className="btn-primary text-sm">
              {saving ? 'Creating...' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {pixels.map((pixel) => (
          <div key={pixel.id} className="glass-card px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${pixel.isActive ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-gray-500/15 text-slate-400 dark:text-gray-400'}`}>
                  <Code2 size={16} />
                </div>
                <div className="transition-colors">
                  <p className="text-sm font-medium text-slate-900 dark:text-white transition-colors">{pixel.name}</p>
                  <p className="text-xs text-slate-500 dark:text-gray-500 transition-colors">{pixel.domain}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
                  pixel.isActive ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' : 'bg-slate-100 dark:bg-gray-500/20 text-slate-500 dark:text-gray-400 border-slate-200 dark:border-gray-500/30'
                }`}>
                  {pixel.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            {/* Snippet */}
            <div className="bg-slate-50 dark:bg-black/30 rounded-xl p-3 border border-slate-200 dark:border-white/[0.06] transition-colors">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-slate-500 dark:text-gray-500 uppercase tracking-wider transition-colors">Embed Snippet</p>
                <button
                  onClick={() => copySnippet(pixel.apiKey)}
                  className="text-xs text-brand-400 hover:text-brand-300"
                >
                  {copied === pixel.apiKey ? '✓ Copied!' : 'Copy'}
                </button>
              </div>
              <code className="text-xs text-slate-600 dark:text-gray-300 font-mono break-all transition-colors">
                &lt;script src="http://localhost:4000/snap.js" data-api-key="{pixel.apiKey}" async&gt;&lt;/script&gt;
              </code>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
