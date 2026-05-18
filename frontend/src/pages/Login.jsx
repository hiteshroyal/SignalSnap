import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Signal, Eye, EyeOff, Zap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import SignalLogo from '../components/SignalLogo';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('admin@signalsnap.io');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: 'Admin', email: 'admin@signalsnap.io', password: 'admin123', color: 'brand' },
    { label: 'Manager', email: 'manager@signalsnap.io', password: 'manager123', color: 'purple' },
    { label: 'SDR', email: 'sdr1@signalsnap.io', password: 'sdr123', color: 'emerald' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:flex-1 flex-col justify-between p-12 relative overflow-hidden bg-brand-900 dark:bg-[#080814] transition-colors">
        {/* Background effects */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-600/15 rounded-full blur-3xl" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <SignalLogo size={48} showText={true} />
        </div>

        {/* Hero text */}
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Turn anonymous visitors<br />
            into <span className="text-gradient">qualified leads</span>
          </h1>
          <p className="text-gray-400 text-lg max-w-md">
            Real-time behavioral tracking, AI-powered intent scoring, and instant sales routing — all in one platform.
          </p>

          {/* Stats */}
          <div className="mt-10 grid grid-cols-3 gap-6">
            {[
              { label: 'Avg Response Time', value: '<200ms' },
              { label: 'Lead Accuracy', value: '94%' },
              { label: 'Pipeline Coverage', value: '3×' },
            ].map(({ label, value }) => (
              <div key={label} className="glass-card p-4">
                <p className="text-2xl font-bold text-gradient">{value}</p>
                <p className="text-xs text-gray-500 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Features list */}
        <div className="relative z-10 flex flex-wrap gap-3">
          {['Real-time Tracking', 'Intent Scoring', 'Auto-routing', 'WebSocket Updates'].map((f) => (
            <span key={f} className="flex items-center gap-1.5 text-xs text-gray-400 bg-white/[0.04] px-3 py-1.5 rounded-full border border-white/[0.06]">
              <Zap size={10} className="text-brand-400" />
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Right panel — Login form */}
      <div className="flex-1 lg:max-w-md flex flex-col justify-center px-8 py-12 bg-slate-50 dark:bg-[#0a0a14] transition-colors">
        <div className="max-w-sm mx-auto w-full">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <SignalLogo size={36} showText={true} />
          </div>

          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1 transition-colors">Welcome back</h2>
          <p className="text-slate-500 dark:text-gray-400 text-sm mb-8 transition-colors">Sign in to your command center</p>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1.5 transition-colors">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@company.com"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-500 dark:text-gray-400 mb-1.5 transition-colors">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-10"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 hover:text-slate-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-base font-semibold mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8">
            <p className="text-xs text-slate-500 dark:text-gray-500 text-center mb-3 transition-colors">Demo accounts</p>
            <div className="grid grid-cols-3 gap-2">
              {demoAccounts.map(({ label, email: demoEmail, password: demoPass, color }) => (
                <button
                  key={label}
                  id={`demo-${label.toLowerCase()}-btn`}
                  onClick={() => { setEmail(demoEmail); setPassword(demoPass); }}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    color === 'brand' ? 'bg-brand-50 dark:bg-brand-600/20 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-500/30 hover:bg-brand-100 dark:hover:bg-brand-600/30' :
                    color === 'purple' ? 'bg-purple-50 dark:bg-purple-600/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-500/30 hover:bg-purple-100 dark:hover:bg-purple-600/30' :
                    'bg-emerald-50 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-600/30'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
