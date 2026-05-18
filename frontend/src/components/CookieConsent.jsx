import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Cookie, X, Check, ArrowRight } from 'lucide-react';
import { getCookie, setCookie, generateSessionId } from '../utils/cookies';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if consent already exists
    const consent = getCookie('snap_consent');
    
    // Ensure session ID exists (7 days)
    if (!getCookie('snap_sid')) {
      setCookie('snap_sid', generateSessionId(), 7);
    }

    if (!consent) {
      // Show banner after a short delay
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleConsent = (value) => {
    try {
      setCookie('snap_consent', value ? 'true' : 'false', 30);
      setIsVisible(false);
      
      // If accepted, we might want to trigger a pixel event or just reload
      if (value) {
        console.log('✅ Cookie consent granted');
      } else {
        console.log('❌ Cookie consent declined');
      }
    } catch (err) {
      console.error('Failed to handle consent:', err);
      setIsVisible(false); // Hide anyway to avoid blocking
    }
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-6 left-6 right-6 z-[100] flex justify-center pointer-events-none"
        >
          <div className="max-w-3xl w-full bg-white dark:bg-[#0c0c1a] border border-slate-200 dark:border-white/[0.08] shadow-[0_20px_50px_rgba(0,0,0,0.3)] rounded-3xl p-6 pointer-events-auto flex flex-col md:flex-row items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 flex-shrink-0">
              <Cookie size={28} />
            </div>
            
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Cookies & Privacy</h3>
              <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed">
                We use cookies to improve your lead intelligence experience and track anonymous visitor behavior. By clicking "Accept", you agree to our data collection policy.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button 
                onClick={() => handleConsent(false)}
                className="flex-1 md:flex-none px-6 py-3 rounded-xl text-sm font-semibold text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-all"
              >
                Decline
              </button>
              
              <button 
                onClick={() => handleConsent(true)}
                className="flex-1 md:flex-none px-8 py-3 rounded-xl text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2"
              >
                Accept All
                <Check size={16} />
              </button>
            </div>

            <button 
              onClick={() => setIsVisible(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
