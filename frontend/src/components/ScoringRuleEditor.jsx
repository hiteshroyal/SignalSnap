import { useState } from 'react';
import { Save, Trash2, Plus, Info } from 'lucide-react';
import api from '../api/axios';

const EVENT_TYPES = [
  'PAGE_VIEW', 'BUTTON_CLICK', 'FORM_SUBMIT', 'EMAIL_CLICK',
  'RETURN_VISIT', 'PRICING_VIEW', 'DEMO_REQUEST',
];

const EVENT_TYPE_LABELS = {
  PAGE_VIEW: 'Page View',
  BUTTON_CLICK: 'Button Click',
  FORM_SUBMIT: 'Form Submission',
  EMAIL_CLICK: 'Email Click',
  RETURN_VISIT: 'Return Visit',
  PRICING_VIEW: 'Pricing Page View',
  DEMO_REQUEST: 'Demo Request',
};

export default function ScoringRuleEditor({ rules, onUpdate }) {
  const [editingRule, setEditingRule] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newRule, setNewRule] = useState(null);
  const [error, setError] = useState('');

  const handleSave = async (rule) => {
    setSaving(true);
    setError('');
    try {
      if (rule.id) {
        await api.put(`/api/admin/scoring-rules/${rule.id}`, {
          weight: parseInt(rule.weight, 10),
          name: rule.name,
          description: rule.description,
          isActive: rule.isActive,
        });
      } else {
        await api.post('/api/admin/scoring-rules', {
          name: rule.name,
          eventType: rule.eventType,
          weight: parseInt(rule.weight, 10),
          description: rule.description,
        });
      }
      setEditingRule(null);
      setNewRule(null);
      onUpdate?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save rule');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this scoring rule?')) return;
    try {
      await api.delete(`/api/admin/scoring-rules/${id}`);
      onUpdate?.();
    } catch (err) {
      setError('Failed to delete rule');
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          Rules are fetched from the database — changes apply immediately to all new events.
        </p>
        <button
          id="add-rule-btn"
          onClick={() => setNewRule({ name: '', eventType: 'PAGE_VIEW', weight: 10, description: '', isActive: true })}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={14} />
          Add Rule
        </button>
      </div>

      {/* New Rule Form */}
      {newRule && (
        <RuleForm
          rule={newRule}
          onSave={handleSave}
          onCancel={() => setNewRule(null)}
          saving={saving}
          isNew
        />
      )}

      {/* Existing Rules */}
      <div className="space-y-3">
        {rules.map((rule) => (
          <div key={rule.id}>
            {editingRule?.id === rule.id ? (
              <RuleForm
                rule={editingRule}
                onChange={setEditingRule}
                onSave={handleSave}
                onCancel={() => setEditingRule(null)}
                saving={saving}
              />
            ) : (
              <div className={`glass-card p-4 flex items-center gap-4 ${!rule.isActive ? 'opacity-50' : ''}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">{rule.name}</p>
                    {!rule.isActive && (
                      <span className="text-[10px] bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded-full border border-gray-500/20">
                        Inactive
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-brand-400 font-mono">{EVENT_TYPE_LABELS[rule.eventType]}</span>
                    {rule.description && (
                      <span className="text-xs text-gray-500">{rule.description}</span>
                    )}
                  </div>
                </div>

                {/* Weight bar */}
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-bold text-white">+{rule.weight}</p>
                    <p className="text-[10px] text-gray-500">points</p>
                  </div>
                  <div className="w-16 h-16 relative">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 50 50">
                      <circle cx="25" cy="25" r="20" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                      <circle
                        cx="25" cy="25" r="20"
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="4"
                        strokeDasharray={2 * Math.PI * 20}
                        strokeDashoffset={2 * Math.PI * 20 * (1 - rule.weight / 100)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-bold text-brand-400">{rule.weight}%</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingRule({ ...rule })}
                    className="btn-ghost text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className="btn-ghost text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RuleForm({ rule, onChange, onSave, onCancel, saving, isNew = false }) {
  const [form, setForm] = useState(rule);

  const update = (field, value) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    onChange?.(updated);
  };

  return (
    <div className="glass-card p-5 border border-brand-500/30">
      <p className="text-sm font-semibold text-white mb-4">{isNew ? 'New Scoring Rule' : 'Edit Rule'}</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Rule Name</label>
          <input
            className="input-field"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="e.g. Pricing Page View"
          />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Event Type</label>
          <select
            className="input-field"
            value={form.eventType}
            onChange={(e) => update('eventType', e.target.value)}
            disabled={!isNew}
          >
            {['PAGE_VIEW', 'BUTTON_CLICK', 'FORM_SUBMIT', 'EMAIL_CLICK', 'RETURN_VISIT', 'PRICING_VIEW', 'DEMO_REQUEST'].map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Weight (0–100 points)</label>
          <input
            className="input-field"
            type="number"
            min="0"
            max="100"
            value={form.weight}
            onChange={(e) => update('weight', e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Description</label>
          <input
            className="input-field"
            value={form.description || ''}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Optional description"
          />
        </div>
      </div>
      <div className="flex items-center gap-3 mt-4">
        <button
          onClick={() => onSave(form)}
          disabled={saving || !form.name}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Save size={14} />
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button onClick={onCancel} className="btn-secondary text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}
