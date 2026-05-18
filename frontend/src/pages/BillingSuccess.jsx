import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, RefreshCw, ArrowRight, Zap } from 'lucide-react';
import api from '../api/axios';

export default function BillingSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing');
  const plan = searchParams.get('plan') || 'PRO';

  useEffect(() => {
    // We wait a bit for the webhook to potentially process
    const timer = setTimeout(() => {
      setStatus('success');
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0c0c1a] flex items-center justify-center p-6">
      <div className="max-w-md w-full glass-card p-8 text-center animate-scaleIn">
        <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          {status === 'processing' ? (
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
          ) : (
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          )}
        </div>

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          {status === 'processing' ? 'Processing Upgrade...' : 'Upgrade Successful!'}
        </h1>
        
        <p className="text-slate-500 dark:text-gray-400 mb-8">
          {status === 'processing' 
            ? `We're finalizing your ${plan} subscription. One moment...`
            : `Your organization has been upgraded to the ${plan} plan. You now have full access to all premium features.`}
        </p>

        <div className="space-y-3">
          <Link
            to="/settings?tab=billing"
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            Go to Billing Settings
            <ArrowRight size={16} />
          </Link>
          
          <Link
            to="/"
            className="text-sm text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-200 dark:border-white/5">
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-gray-500">
            <Zap size={12} className="text-brand-500" />
            SignalSnap Secure Billing
          </div>
        </div>
      </div>
    </div>
  );
}
