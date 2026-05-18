import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Server, Database, Activity, Code, Shield, Cpu, 
  Terminal, Globe, Zap, Box, Key, Network 
} from 'lucide-react';
import SignalLogo from '../components/SignalLogo';

// Dummy data components for clean layout
const SectionHeading = ({ title, icon: Icon, description }) => (
  <div className="mb-8">
    <div className="flex items-center gap-3 mb-2">
      <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/20 text-brand-400">
        <Icon size={20} />
      </div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
    </div>
    {description && <p className="text-slate-500 dark:text-gray-400">{description}</p>}
  </div>
);

const FeatureCard = ({ title, description, icon: Icon, colorClass }) => (
  <div className="p-6 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.05] hover:border-slate-300 dark:hover:border-white/[0.1] transition-all hover:shadow-lg dark:hover:shadow-2xl">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${colorClass}`}>
      <Icon size={20} />
    </div>
    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed">{description}</p>
  </div>
);

const CodeSnippet = ({ title, method, endpoint, code }) => (
  <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
    <div className="flex items-center gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800">
      <div className="flex gap-1.5">
        <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
        <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
        <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
      </div>
      <span className="text-xs font-mono text-slate-400 ml-2">{title}</span>
      {method && endpoint && (
        <div className="ml-auto flex items-center gap-2 text-xs font-mono">
          <span className={`px-1.5 py-0.5 rounded ${method === 'GET' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>{method}</span>
          <span className="text-slate-300">{endpoint}</span>
        </div>
      )}
    </div>
    <div className="p-4 overflow-x-auto">
      <pre className="text-sm font-mono text-slate-300 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  </div>
);

export default function Docs() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a14] overflow-y-auto pb-24 selection:bg-brand-500/30">
      
      {/* Header Banner */}
      <div className="relative border-b border-slate-200 dark:border-white/[0.05] overflow-hidden bg-white dark:bg-[#0c0c1a]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.15),transparent_50%)] pointer-events-none" />
        <div className="max-w-6xl mx-auto px-8 py-16 relative z-10">
          <div className="flex items-center gap-6 mb-6">
            <SignalLogo size={64} isLoader={false} />
            <div>
              <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">System Blueprint</h1>
              <p className="text-lg text-slate-500 dark:text-gray-400">Documentation, architecture, and APIs for SignalSnap v2.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-12 space-y-24">

        {/* 1. Product Overview */}
        <section>
          <SectionHeading 
            title="Product Overview" 
            icon={Globe}
            description="SignalSnap is an enterprise-grade real-time lead intelligence platform." 
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard 
              title="Real-Time Tracking" 
              description="A lightweight vanilla JS pixel tracks anonymous visitors and correlates sessions across devices in real-time."
              icon={Activity}
              colorClass="bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20"
            />
            <FeatureCard 
              title="Hybrid AI Scoring" 
              description="Rule-based thresholds combined with a logistic-regression AI heuristic to determine high-intent leads instantly."
              icon={Cpu}
              colorClass="bg-purple-500/10 text-purple-500 dark:text-purple-400 border border-purple-500/20"
            />
            <FeatureCard 
              title="Multi-Tenant SaaS" 
              description="Complete data isolation via organization IDs, JWT authentication, and secure per-tenant configuration APIs."
              icon={Shield}
              colorClass="bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20"
            />
          </div>
        </section>

        {/* 2. Architecture & Real-Time Flow Visualization */}
        <section>
          <SectionHeading 
            title="Architecture Pipeline" 
            icon={Network}
            description="How data flows from the client pixel to the dashboard in milliseconds." 
          />
          <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 relative overflow-hidden">
            {/* Visual Pipeline Nodes */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-0 relative z-10">
              
              {/* Node 1: Pixel */}
              <div className="flex flex-col items-center">
                <motion.div 
                  className="w-16 h-16 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400 relative"
                  animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity }}
                >
                  <Code size={24} />
                  <div className="absolute inset-0 rounded-2xl border-2 border-blue-400 animate-ping opacity-20" />
                </motion.div>
                <span className="mt-3 text-sm font-medium text-slate-300">snap.js Pixel</span>
              </div>

              {/* Connecting line */}
              <div className="hidden md:block flex-1 h-px bg-slate-700 relative mx-4">
                <motion.div className="absolute top-1/2 -translate-y-1/2 left-0 w-2 h-2 rounded-full bg-blue-400" animate={{ left: ["0%", "100%"] }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} />
              </div>

              {/* Node 2: Backend */}
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400 relative">
                  <Server size={32} />
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-[10px] font-bold text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]">API</div>
                </div>
                <span className="mt-3 text-sm font-medium text-slate-300">Node API</span>
              </div>

              {/* Connecting lines branching */}
              <div className="hidden md:flex flex-col justify-center items-center px-4 gap-6">
                <motion.div className="w-16 h-px bg-slate-700 relative"><motion.div className="absolute top-1/2 -translate-y-1/2 left-0 w-2 h-2 rounded-full bg-emerald-400" animate={{ left: ["0%", "100%"] }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} /></motion.div>
                <motion.div className="w-16 h-px bg-slate-700 relative"><motion.div className="absolute top-1/2 -translate-y-1/2 left-0 w-2 h-2 rounded-full bg-cyan-400" animate={{ left: ["0%", "100%"] }} transition={{ duration: 1, delay: 0.5, repeat: Infinity, ease: "linear" }} /></motion.div>
              </div>

              {/* Node 3 & 4 (Stacked) */}
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Database size={20} />
                  </div>
                  <span className="text-sm font-medium text-slate-300">PostgreSQL</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Zap size={20} />
                  </div>
                  <span className="text-sm font-medium text-slate-300">WebSocket</span>
                </div>
              </div>

              {/* Final connecting line */}
              <div className="hidden md:block flex-1 h-px bg-slate-700 relative mx-4">
                <motion.div className="absolute top-1/2 -translate-y-1/2 left-0 w-2 h-2 rounded-full bg-brand-400" animate={{ left: ["0%", "100%"] }} transition={{ duration: 1.5, delay: 0.2, repeat: Infinity, ease: "linear" }} />
              </div>

              {/* Node 5: Dashboard */}
              <div className="flex flex-col items-center">
                <motion.div 
                  className="w-16 h-16 rounded-2xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 shadow-[0_0_30px_rgba(99,102,241,0.2)]"
                  animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}
                >
                  <LayoutDashboard size={24} />
                </motion.div>
                <span className="mt-3 text-sm font-medium text-slate-300">React Client</span>
              </div>

            </div>
          </div>
        </section>

        {/* 3. Database Schema */}
        <section>
          <SectionHeading 
            title="Database Schema" 
            icon={Database}
            description="Core Prisma models that power multi-tenancy and data aggregation." 
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CodeSnippet 
              title="schema.prisma (Organization)" 
              code={`model Organization {
  id          String   @id @default(uuid())
  name        String
  plan        PlanType @default(FREE)
  leads       Lead[]
  users       User[]
  settings    OrgSettings?
  pixel       TrackingPixel?
}`} 
            />
            <CodeSnippet 
              title="schema.prisma (Lead & Event)" 
              code={`model Lead {
  id          String   @id @default(uuid())
  orgId       String
  score       Int      @default(0)
  status      Status   @default(NEW)
  events      SignalEvent[]
}

model SignalEvent {
  type        EventType // PAGE_VIEW, CLICK...
  metadata    Json?
}`} 
            />
          </div>
        </section>

        {/* 4. API Endpoints */}
        <section>
          <SectionHeading 
            title="REST API Endpoints" 
            icon={Terminal}
            description="Backend routes secured via JWT Bearer authentication." 
          />
          <div className="space-y-4">
            <CodeSnippet 
              title="Fetch Organization Settings" 
              method="GET"
              endpoint="/api/settings"
              code={`// Returns:
{
  "org": { "id": "uuid", "name": "Acme Corp" },
  "settings": {
    "hotLeadThreshold": 75,
    "aiScoringEnabled": true,
    ...
  },
  "pixel": { "snippet": "<script>..." }
}`} 
            />
            <CodeSnippet 
              title="Ingest Pixel Event (Public)" 
              method="POST"
              endpoint="/api/track"
              code={`// Payload:
{
  "apiKey": "snap_12345",
  "sessionId": "anon-session-abc",
  "eventType": "PAGE_VIEW",
  "url": "https://example.com/pricing"
}
// Triggers background scoring & Redis job`} 
            />
          </div>
        </section>

        {/* 5. Future Roadmap */}
        <section>
          <SectionHeading 
            title="Roadmap & Deployment" 
            icon={Box}
            description="Production rollout instructions and upcoming features." 
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.05]">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Production Deployment</h3>
              <ul className="space-y-3 text-sm text-slate-500 dark:text-gray-400">
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-brand-500" /> Docker Compose for Redis & Postgres.</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-brand-500" /> PM2 or Docker for Node.js API (Port 5000).</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-brand-500" /> Vercel or Nginx for React Frontend.</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-brand-500" /> Set CORS `ALLOWED_ORIGINS` to domain.</li>
              </ul>
            </div>
            <div className="p-6 rounded-2xl bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.05]">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Future Enhancements</h3>
              <ul className="space-y-3 text-sm text-slate-500 dark:text-gray-400">
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> LLM Integration for Lead Summaries.</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Stripe Integration for Pro Plans.</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Slack / Discord Webhook Notifications.</li>
                <li className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Native Mobile Push Notifications.</li>
              </ul>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
