import React from 'react';
import { Info, Shield, Layers, Cpu, Server, Lock, Globe } from 'lucide-react';
import { GlowCard } from '../components/GlowCard';

export const About: React.FC = () => {
  return (
    <div className="flex flex-col gap-10">
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <Info className="text-indigo-400" /> About PhishGuard AI
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Technical specifications, clean architecture specifications, and threat scoring pipeline diagrams.
        </p>
      </div>

      {/* Overview Card */}
      <GlowCard glowColor="indigo" className="leading-relaxed">
        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <Shield className="text-indigo-400 w-5 h-5" /> Threat Detection Framework
        </h3>
        <p className="text-slate-400 text-sm">
          PhishGuard AI is an automated, real-time threat detection system designed to intercept deceptive URLs and phishing lures. It uses an ensemble scoring system that blends machine learning prediction vectors, rule-based text analysis, Google Safe Browsing, and VirusTotal reputation databases.
        </p>
      </GlowCard>

      {/* Detection Scoring Pipeline */}
      <div className="grid md:grid-cols-2 gap-8">
        <GlowCard glowColor="cyan" className="flex flex-col gap-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Cpu className="text-cyan-400 w-5 h-5" /> Layered Scoring Engine
          </h3>
          <div className="flex flex-col gap-4 text-xs text-slate-400">
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-extrabold flex items-center justify-center shrink-0">1</span>
              <div>
                <strong className="text-slate-200 block text-sm">ML RandomForest Classifier</strong>
                Feature extractor processes the target URL length, dot count, subdomain parameters, and HTTPS availability to pass to a trained RandomForest model for a base probability.
              </div>
            </div>
            
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-extrabold flex items-center justify-center shrink-0">2</span>
              <div>
                <strong className="text-slate-200 block text-sm">Lexical & NLP Rules</strong>
                Searches message bodies for trigger patterns: urgency tones (e.g. suspended, verify), financial hooks, brand names, and symbol manipulation/obfuscation.
              </div>
            </div>

            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-extrabold flex items-center justify-center shrink-0">3</span>
              <div>
                <strong className="text-slate-200 block text-sm">Google Safe Browsing v4</strong>
                URLs are cross-referenced with Google's dangerous resources lists. A positive threat hit triggers an immediate +25% score boost.
              </div>
            </div>

            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-extrabold flex items-center justify-center shrink-0">4</span>
              <div>
                <strong className="text-slate-200 block text-sm">VirusTotal Multi-Scanners</strong>
                For URLs scanned with over 70% confidence, the API retrieves reputation hashes. Detections exceeding 10% scanner ratios trigger a +15% boost.
              </div>
            </div>
          </div>
        </GlowCard>

        {/* Clean Architecture Section */}
        <GlowCard glowColor="purple" className="flex flex-col gap-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="text-purple-400 w-5 h-5" /> Clean Architecture Layout
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            The application is built using decoupled domain layers to isolate logic, handle fail-safes, and easily switch database storage nodes.
          </p>
          <div className="border border-white/5 bg-slate-950/45 rounded-xl p-4 flex flex-col gap-2 font-semibold text-xs leading-loose">
            <div className="flex justify-between items-center px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded">
              <span>Gateways / Presentation UI</span>
              <span className="font-mono text-[10px]">React + Tailwind</span>
            </div>
            <div className="flex justify-between items-center px-3 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded">
              <span>Controllers / Routers</span>
              <span className="font-mono text-[10px]">Flask Blueprint APIs</span>
            </div>
            <div className="flex justify-between items-center px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded">
              <span>Use Cases / Detection Services</span>
              <span className="font-mono text-[10px]">detector.py facade</span>
            </div>
            <div className="flex justify-between items-center px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded">
              <span>Entities & DB Storage Adapters</span>
              <span className="font-mono text-[10px]">MongoDB Atlas</span>
            </div>
          </div>
        </GlowCard>
      </div>

      {/* Tech stack specifications logs */}
      <div className="flex flex-col gap-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
          System Stack Specifications
        </h3>
        <GlowCard glowColor="indigo" className="p-0 overflow-hidden">
          <div className="divide-y divide-white/5 text-sm">
            <div className="p-4 flex justify-between items-center">
              <span className="text-slate-400 font-semibold flex items-center gap-2">
                <Lock size={16} className="text-slate-500" /> Python Backend Framework
              </span>
              <span className="font-mono text-slate-200 text-xs">Flask v3.0.3 + Gunicorn</span>
            </div>
            <div className="p-4 flex justify-between items-center">
              <span className="text-slate-400 font-semibold flex items-center gap-2">
                <Server size={16} className="text-slate-500" /> Database Integration
              </span>
              <span className="font-mono text-slate-200 text-xs">PyMongo[srv] v4.7.1 + In-Memory Fallback</span>
            </div>
            <div className="p-4 flex justify-between items-center">
              <span className="text-slate-400 font-semibold flex items-center gap-2">
                <Layers size={16} className="text-slate-500" /> AI Classification Library
              </span>
              <span className="font-mono text-slate-200 text-xs">Scikit-Learn v1.4.2 (RandomForest)</span>
            </div>
            <div className="p-4 flex justify-between items-center">
              <span className="text-slate-400 font-semibold flex items-center gap-2">
                <Globe size={16} className="text-slate-500" /> Client App Builder
              </span>
              <span className="font-mono text-slate-200 text-xs">React v19 + TypeScript v6 + Vite v8</span>
            </div>
          </div>
        </GlowCard>
      </div>
    </div>
  );
};
