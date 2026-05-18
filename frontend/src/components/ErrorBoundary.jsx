import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // You can also log the error to an error reporting service
    console.error("SignalSnap Error Boundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0a0a14] px-6">
          <div className="max-w-md w-full p-8 rounded-3xl bg-white dark:bg-[#0c0c1a] border border-slate-200 dark:border-white/[0.06] shadow-2xl text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="text-amber-500" size={32} />
            </div>
            
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              Something went wrong
            </h1>
            
            <p className="text-slate-500 dark:text-gray-400 mb-8 leading-relaxed">
              We encountered a runtime error. Don't worry, your data is safe. Try refreshing the page or returning home.
            </p>

            <div className="flex flex-col gap-3">
              <button 
                onClick={() => window.location.reload()}
                className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition-all shadow-lg shadow-brand-500/25"
              >
                <RefreshCw size={18} />
                Refresh Page
              </button>
              
              <button 
                onClick={this.handleReset}
                className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-slate-200 dark:bg-white/[0.05] hover:bg-slate-300 dark:hover:bg-white/[0.1] text-slate-900 dark:text-white font-semibold transition-all"
              >
                <Home size={18} />
                Back to Dashboard
              </button>
            </div>

            {process.env.NODE_ENV !== 'production' && (
              <div className="mt-8 p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-left overflow-hidden">
                <p className="text-[10px] font-mono text-red-500/80 uppercase tracking-widest mb-2">Error Details</p>
                <p className="text-xs font-mono text-slate-500 dark:text-gray-500 break-all">
                  {this.state.error?.toString()}
                </p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}

export default ErrorBoundary;
