import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Signal, ArrowRight, Zap, Target, Users, BarChart } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import SignalLogo from '../components/SignalLogo';

const MOCK_EVENTS = [
  { id: 1, type: 'PAGE_VIEW', email: 'unknown@visitor', company: 'Acme Corp', delay: 0 },
  { id: 2, type: 'PRICING_VIEW', email: 'unknown@visitor', company: 'Acme Corp', delay: 1500 },
  { id: 3, type: 'FORM_SUBMIT', email: 'sarah.chen@acme.com', company: 'Acme Corp', delay: 3500 },
  { id: 4, type: 'AI_SCORE', score: 92, label: 'Hot Lead Identified', delay: 4500 },
];

function LivePreview() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let timeouts = [];
    
    const startSequence = () => {
      setEvents([]);
      MOCK_EVENTS.forEach((ev) => {
        const t = setTimeout(() => {
          setEvents((prev) => [...prev, ev]);
        }, ev.delay);
        timeouts.push(t);
      });
      // Loop sequence
      timeouts.push(setTimeout(startSequence, 8000));
    };

    startSequence();
    return () => timeouts.forEach(clearTimeout);
  }, []);

  return (
    <div className="glass-card overflow-hidden w-full max-w-md mx-auto h-[320px] relative">
      <div className="p-4 border-b border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-[#0c0c1a] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-600 dark:text-gray-300 tracking-wider uppercase">Live Feed Preview</span>
        </div>
        <Signal className="w-4 h-4 text-brand-500" />
      </div>
      
      <div className="p-4 space-y-3 relative z-10">
        {events.map((ev, i) => (
          <div key={i} className="animate-fadeSlideIn p-3 rounded-xl border bg-white dark:bg-white/[0.03] border-slate-200 dark:border-white/[0.05] shadow-sm">
            {ev.type === 'AI_SCORE' ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center border border-red-200 dark:border-red-500/30">
                    <Zap className="w-4 h-4 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-600 dark:text-red-400">{ev.label}</p>
                    <p className="text-xs text-slate-500 dark:text-gray-400">Pushing to CRM & Slack</p>
                  </div>
                </div>
                <div className="text-2xl font-black text-red-600 dark:text-red-400">{ev.score}</div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                  ev.type === 'FORM_SUBMIT' 
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-500/30'
                }`}>
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-gray-100">{ev.email}</p>
                  <p className="text-xs text-slate-500 dark:text-gray-400">{ev.type.replace('_', ' ')} • {ev.company}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white dark:from-[#0B0F19] to-transparent pointer-events-none" />
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden transition-colors duration-300">
      
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-brand-500/20 dark:bg-brand-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-500/20 dark:bg-purple-600/10 blur-[120px] pointer-events-none" />

      {/* Navbar */}
      <header className="px-6 md:px-12 py-6 flex items-center justify-between relative z-20">
        <SignalLogo size={44} showText={true} />
        
        <div className="flex items-center gap-6">
          <ThemeToggle />
          <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-gray-300 dark:hover:text-white transition-colors">
            Log in
          </Link>
          <Link to="/login" className="btn-primary">
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col md:flex-row items-center justify-center px-6 md:px-12 py-12 gap-12 md:gap-24 relative z-10 max-w-7xl mx-auto w-full">
        
        <div className="flex-1 space-y-8 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 text-brand-700 dark:text-brand-300 text-sm font-medium animate-fadeSlideUp">
            <Zap className="w-4 h-4" />
            SignalSnap v2.0 is now live
          </div>
          
          <h2 className="text-5xl md:text-7xl font-black text-slate-900 dark:text-white leading-[1.1] tracking-tight animate-fadeSlideUp" style={{ animationDelay: '100ms' }}>
            Turn Anonymous Traffic into <span className="text-gradient">Revenue.</span>
          </h2>
          
          <p className="text-lg md:text-xl text-slate-600 dark:text-gray-400 max-w-2xl mx-auto md:mx-0 animate-fadeSlideUp leading-relaxed" style={{ animationDelay: '200ms' }}>
            The AI-powered lead intelligence platform that tracks visitors, scores their intent in real-time, and routes the hottest leads straight to your sales team.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start animate-fadeSlideUp" style={{ animationDelay: '300ms' }}>
            <Link to="/login" className="btn-primary px-8 py-4 text-lg w-full sm:w-auto flex items-center justify-center gap-2">
              Start Free Trial <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login" className="btn-secondary px-8 py-4 text-lg w-full sm:w-auto flex items-center justify-center">
              View Demo
            </Link>
          </div>
          
          <div className="flex items-center gap-8 justify-center md:justify-start pt-8 animate-fadeSlideUp" style={{ animationDelay: '400ms' }}>
            <div className="flex flex-col">
              <span className="text-3xl font-black text-slate-900 dark:text-white">40%</span>
              <span className="text-xs text-slate-500 dark:text-gray-400 uppercase tracking-wider font-semibold mt-1">Higher Conversion</span>
            </div>
            <div className="w-px h-12 bg-slate-200 dark:bg-white/10" />
            <div className="flex flex-col">
              <span className="text-3xl font-black text-slate-900 dark:text-white">&lt;1s</span>
              <span className="text-xs text-slate-500 dark:text-gray-400 uppercase tracking-wider font-semibold mt-1">Real-time Routing</span>
            </div>
          </div>
        </div>

        <div className="flex-1 w-full animate-fadeSlideIn" style={{ animationDelay: '300ms' }}>
          <LivePreview />
        </div>

      </main>

      {/* Feature Section */}
      <section className="bg-slate-50 dark:bg-[#0c0c1a] border-t border-slate-200 dark:border-white/[0.05] py-24 relative z-10 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Intelligence at every step</h3>
            <p className="text-slate-600 dark:text-gray-400">Everything you need to close deals faster.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Target, title: 'Identity Resolution', desc: 'Instantly uncover the companies and professionals browsing your site.' },
              { icon: Zap, title: 'AI Intent Scoring', desc: 'Our machine learning models score leads based on behavioral signals.' },
              { icon: Users, title: 'Real-time Routing', desc: 'Push hot leads directly to your CRM or Slack channel the moment they qualify.' },
            ].map((feature, i) => {
              const Icon = feature.icon;
              return (
                <div key={i} className="glass-card p-8 hover:border-brand-500/30 transition-colors">
                  <div className="w-12 h-12 rounded-2xl bg-brand-100 dark:bg-brand-500/10 flex items-center justify-center mb-6">
                    <Icon className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                  </div>
                  <h4 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">{feature.title}</h4>
                  <p className="text-slate-600 dark:text-gray-400 leading-relaxed">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

    </div>
  );
}
