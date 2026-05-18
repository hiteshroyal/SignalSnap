import React, { useEffect, useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WebSocketContext } from '../contexts/WebSocketContext';

export default function SignalLogo({ 
  size = 40, 
  draggable = false, 
  showText = false, 
  isLoader = false,
  className = "" 
}) {
  const wsCtx = useContext(WebSocketContext);
  const events = wsCtx?.events || [];
  const [isPulsing, setIsPulsing] = useState(false);

  // Check for recent events (last 5 seconds) to trigger the "burst" state
  useEffect(() => {
    if (!events || events.length === 0) return;
    const latest = events[0]; // assuming latest is at index 0 based on feed
    if (Date.now() - latest.ts < 5000) {
      setIsPulsing(true);
      const timer = setTimeout(() => setIsPulsing(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [events]);

  // Adjust pulse speed based on mode
  const pulseDuration = isLoader ? 1 : isPulsing ? 0.3 : 3;
  const glowOpacity = isLoader ? 0.8 : isPulsing ? 1 : 0.3;

  const dragProps = draggable ? {
    drag: true,
    dragSnapToOrigin: true,
    dragElastic: 0.2,
    dragTransition: { bounceStiffness: 600, bounceDamping: 20 },
    whileDrag: { scale: 1.1, zIndex: 50, cursor: 'grabbing' }
  } : {};

  return (
    <motion.div 
      className={`relative flex items-center gap-3 ${draggable ? 'cursor-grab' : ''} ${className}`}
      {...dragProps}
      whileHover={!isLoader ? "hover" : "idle"}
      whileTap={!isLoader ? "tap" : "idle"}
      initial="idle"
      animate="idle"
    >
      {/* Outer Glow (Underneath the box) */}
      <motion.div 
        className="absolute rounded-xl bg-brand-500 blur-2xl"
        variants={{
          idle: { opacity: 0.2, scale: 1 },
          hover: { opacity: 0.4, scale: 1.1 },
          tap: { opacity: 0.8, scale: 1.2 }
        }}
        style={{ zIndex: -1, width: size, height: size }}
      />

      {/* Icon Container */}
      <motion.div 
        className="relative flex items-center justify-center rounded-xl bg-slate-900 border border-white/10 overflow-hidden shadow-xl flex-shrink-0"
        style={{ width: size, height: size }}
        variants={{
          idle: { scale: 1 },
          hover: { scale: 1.05 },
          tap: { scale: 0.95 }
        }}
      >
        {/* Depth Effect: Noise Texture */}
        <div 
          className="absolute inset-0 opacity-[0.04] mix-blend-overlay pointer-events-none" 
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} 
        />

        {/* Radial Gradient Base */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.15)_0%,rgba(15,23,42,1)_100%)]" />

        {/* Inner Glow Center */}
        <motion.div 
          className="absolute bg-cyan-400/20 blur-xl rounded-full"
          style={{ width: '60%', height: '60%' }}
          animate={{ 
            opacity: isPulsing ? 1 : 0.4,
            scale: isPulsing ? 1.5 : 1
          }}
          transition={{ duration: pulseDuration, repeat: Infinity, repeatType: "reverse" }}
        />

        {/* Halo Rings SVG overlay */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-30 pointer-events-none">
          {/* Ring 1 */}
          <motion.circle 
            cx="50" cy="50" r="35" 
            fill="none" stroke="url(#haloGradient)" strokeWidth="0.5" strokeDasharray="4 6"
            variants={{
              idle: { rotate: 360, scale: isPulsing ? 1.2 : 1, transition: { rotate: { duration: 30, repeat: Infinity, ease: "linear" } } },
              hover: { rotate: 360, scale: 1.1, transition: { rotate: { duration: 15, repeat: Infinity, ease: "linear" } } },
              tap: { scale: 1.3, opacity: 0 }
            }}
            style={{ originX: "50%", originY: "50%" }}
          />
          {/* Ring 2 */}
          <motion.circle 
            cx="50" cy="50" r="45" 
            fill="none" stroke="url(#haloGradient)" strokeWidth="0.5" strokeDasharray="1 4"
            variants={{
              idle: { rotate: -360, scale: isPulsing ? 1.1 : 1, transition: { rotate: { duration: 40, repeat: Infinity, ease: "linear" } } },
              hover: { rotate: -360, scale: 1.1, transition: { rotate: { duration: 20, repeat: Infinity, ease: "linear" } } },
              tap: { scale: 1.4, opacity: 0 }
            }}
            style={{ originX: "50%", originY: "50%" }}
          />
          <defs>
            <linearGradient id="haloGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
        </svg>


        {/* The SVG Logo */}
        <svg viewBox="0 0 24 24" className="w-3/5 h-3/5 relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer radar ring */}
          <motion.circle 
            cx="12" cy="12" r="10" 
            stroke="url(#brandGradient)" strokeWidth="1.5" strokeOpacity="0.4"
            animate={{ r: isPulsing ? [10, 11, 10] : 10 }}
            transition={{ duration: pulseDuration, repeat: Infinity, ease: "easeInOut" }}
          />
          
          {/* Top curve of the "S" waveform */}
          <motion.path 
            d="M 16 6 C 12 3, 6 7, 9.5 10.5" 
            stroke="url(#brandGradient)" strokeWidth="2.2" strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1, y: isPulsing ? [0, -1, 0] : 0 }}
            transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          />
          
          {/* Bottom curve of the "S" waveform */}
          <motion.path 
            d="M 13.5 13.5 C 18 17, 12 21, 8 18" 
            stroke="url(#brandGradient)" strokeWidth="2.2" strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1, y: isPulsing ? [0, 1, 0] : 0 }}
            transition={{ duration: 1.5, delay: 0.2, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          />

          {/* Core lightning cut */}
          <motion.path 
            d="M 14 4 L 9.5 12 H 13 L 10 20 L 14.5 12 H 11 Z"
            fill="url(#lightningGradient)"
            animate={{ 
              opacity: isPulsing ? [1, 0.4, 1] : 0.9, 
              filter: isPulsing ? "drop-shadow(0 0 8px #06B6D4)" : "none",
              scale: isPulsing ? [1, 1.05, 1] : 1
            }}
            transition={{ duration: pulseDuration * 0.5, repeat: Infinity }}
          />

          <defs>
            <linearGradient id="brandGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient id="lightningGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
        </svg>

        {/* Burst ripples when pulsing */}
        <AnimatePresence>
          {isPulsing && !isLoader && (
            <motion.div 
              initial={{ scale: 0.5, opacity: 0.8 }}
              animate={{ scale: 2.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="absolute inset-0 rounded-xl border-2 border-brand-400"
            />
          )}
        </AnimatePresence>
      </motion.div>

      {/* Optional Text */}
      {showText && (
        <div className={`flex flex-col ${isLoader ? 'items-center' : ''}`}>
          <motion.span 
            className={`${isLoader ? 'text-3xl' : 'text-xl'} font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-gray-400 tracking-tight transition-colors`}
            animate={{ opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            SignalSnap
          </motion.span>
          {isLoader && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-xs text-brand-500 font-medium tracking-widest uppercase mt-2 flex flex-col items-center gap-1"
            >
              <motion.span animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.5, repeat: Infinity }}>Scanning Signals...</motion.span>
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
}
