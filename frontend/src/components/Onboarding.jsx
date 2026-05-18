import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Code2, Globe, Signal, CheckCircle2, 
  ArrowRight, Copy, Check, ExternalLink,
  ShieldCheck, Zap, Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Step = ({ number, title, description, active, completed, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex items-start gap-4 p-4 rounded-2xl border transition-all text-left w-full ${
      active 
        ? 'bg-brand-50 dark:bg-brand-600/10 border-brand-200 dark:border-brand-500/30 ring-1 ring-brand-500/20' 
        : completed
        ? 'bg-slate-50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/20'
        : 'bg-white dark:bg-white/[0.02] border-slate-200 dark:border-white/[0.05] hover:border-slate-300 dark:hover:border-white/[0.1]'
    }`}
  >
    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm ${
      active 
        ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/30' 
        : completed
        ? 'bg-emerald-500 text-white'
        : 'bg-slate-100 dark:bg-white/[0.05] text-slate-400 dark:text-gray-600'
    }`}>
      {completed ? <CheckCircle2 size={16} /> : number}
    </div>
    <div className="flex-1">
      <h4 className={`text-sm font-bold mb-0.5 ${
        active ? 'text-brand-900 dark:text-white' : completed ? 'text-emerald-900 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
      }`}>
        {title}
      </h4>
      <p className="text-xs text-slate-500 dark:text-gray-400 leading-relaxed">
        {description}
      </p>
    </div>
    {active && <ArrowRight size={16} className="text-brand-500 mt-1" />}
  </button>
);

export default function Onboarding({ organization }) {
  const [activeStep, setActiveStep] = useState(1);
  const [copied, setCopied] = useState(false);

  const snippet = organization?.pixel?.snippet || `<script src="https://signalsnap.io/snap.js" data-api-key="YOUR_KEY" async></script>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 py-4">
      {/* Left: Steps */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Welcome to SignalSnap</h2>
          <p className="text-slate-500 dark:text-gray-400 mb-6">Let's get your lead intelligence engine running in 3 simple steps.</p>
        </div>

        <div className="space-y-3">
          <Step 
            number={1} 
            title="Configure your Pixel" 
            description="Copy the tracking snippet and configure your unique API key."
            active={activeStep === 1}
            completed={activeStep > 1}
            onClick={() => setActiveStep(1)}
          />
          <Step 
            number={2} 
            title="Deploy to your Website" 
            description="Install the pixel in your header or use our GTM integration."
            active={activeStep === 2}
            completed={activeStep > 2}
            onClick={() => setActiveStep(2)}
          />
          <Step 
            number={3} 
            title="Verify Live Signals" 
            description="Open your site and watch live visitor signals arrive in real-time."
            active={activeStep === 3}
            completed={activeStep > 3}
            onClick={() => setActiveStep(3)}
          />
        </div>

        <div className="pt-6 flex items-center gap-6 border-t border-slate-200 dark:border-white/[0.05]">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">GDPR Ready</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-brand-500" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Secure Data</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-amber-500" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Real-time</span>
          </div>
        </div>
      </div>

      {/* Right: Content Cards */}
      <div className="relative">
        <motion.div 
          key={activeStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card p-8 h-full"
        >
          {activeStep === 1 && (
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-600 dark:text-brand-400 mb-6">
                <Code2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Your Tracking Snippet</h3>
              <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed mb-6">
                Copy and paste this code into the <code className="text-brand-600 font-mono">&lt;head&gt;</code> section of your website.
              </p>
              
              <div className="relative group">
                <pre className="p-4 rounded-xl bg-slate-950 text-emerald-400 font-mono text-xs overflow-x-auto border border-slate-800">
                  {snippet}
                </pre>
                <button 
                  onClick={handleCopy}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all backdrop-blur-sm"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>

              <div className="flex gap-4 pt-4">
                <button onClick={() => setActiveStep(2)} className="btn-primary flex-1">Next Step</button>
                <Link to="/docs" className="btn-secondary flex items-center gap-2">Documentation <ExternalLink size={14} /></Link>
              </div>
            </div>
          )}

          {activeStep === 2 && (
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-6">
                <Globe size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Where to install?</h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <div className="mt-1 w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">HTML Template</p>
                    <p className="text-xs text-slate-500 dark:text-gray-400">Add to your base index.html or theme header.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Tag Manager (GTM)</p>
                    <p className="text-xs text-slate-500 dark:text-gray-400">Use a Custom HTML tag to deploy instantly.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Wordpress / CMS</p>
                    <p className="text-xs text-slate-500 dark:text-gray-400">Use any "Header & Footer Script" plugin.</p>
                  </div>
                </li>
              </ul>
              <div className="flex gap-4 pt-4">
                <button onClick={() => setActiveStep(3)} className="btn-primary flex-1">Continue</button>
              </div>
            </div>
          )}

          {activeStep === 3 && (
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-6">
                <Signal size={32} className="animate-pulse" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Watch it in Action</h3>
              <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed mb-6">
                Once installed, visit your website. Your session will appear in the **Live Feed** instantly!
              </p>
              
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10">
                <p className="text-xs text-amber-600 dark:text-amber-400 font-bold uppercase tracking-widest mb-1">Testing Tip</p>
                <p className="text-xs text-slate-500 dark:text-gray-400">Use an Incognito window to simulate a new anonymous visitor.</p>
              </div>

              <div className="flex gap-4 pt-4">
                <Link to="/live" className="btn-primary flex-1 flex items-center justify-center gap-2">
                  Open Live Feed <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
