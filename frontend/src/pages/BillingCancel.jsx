import { Link } from 'react-router-dom';
import { XCircle, ArrowLeft, CreditCard } from 'lucide-react';

export default function BillingCancel() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0c0c1a] flex items-center justify-center p-6">
      <div className="max-w-md w-full glass-card p-8 text-center animate-scaleIn">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Upgrade Cancelled
        </h1>
        
        <p className="text-slate-500 dark:text-gray-400 mb-8">
          The payment process was cancelled and no charges were made. You can try again whenever you're ready.
        </p>

        <div className="space-y-3">
          <Link
            to="/settings?tab=billing"
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <ArrowLeft size={16} />
            Back to Billing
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
            <CreditCard size={12} />
            SignalSnap Secure Billing
          </div>
        </div>
      </div>
    </div>
  );
}
