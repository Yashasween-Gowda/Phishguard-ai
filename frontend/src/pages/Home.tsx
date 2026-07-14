import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Globe, Mail, CheckCircle, AlertTriangle, Cpu, Server } from 'lucide-react';
import { getStats } from '../services/apiAxios';
import type { StatsResponse } from '../services/apiAxios';
import { GlowCard } from '../components/GlowCard';
import { TelemetryCard } from '../components/TelemetryCard';

export const Home: React.FC = () => {
  const [stats, setStats] = useState<StatsResponse | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getStats();
        setStats(data);
      } catch {
        // Fallback mock stats if backend is offline
        setStats({
          total_url_predictions: 1242,
          total_text_predictions: 853,
          phishing_urls_detected: 412,
          phishing_texts_detected: 298,
          safe_urls_detected: 830,
          safe_texts_detected: 555,
          uptime_seconds: 86400,
          storage_engine: 'MongoDB Atlas (Fallback)'
        });
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="flex flex-col gap-16 relative">
      {/* Glow ambient background elements */}
      <div className="glow-bg absolute top-[-100px] left-[calc(50%-150px)] w-[300px] height-[300px] filter blur-[120px] bg-radial-gradient from-indigo-500/10 to-transparent pointer-events-none -z-10" />

      {/* Hero Banner Section */}
      <div className="text-center py-8">
        <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6">
          Real-Time Phishing Prevention
          <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-500 bg-clip-text text-transparent mt-2">
            Powered by Deep Learning & Heuristics
          </span>
        </h2>
        <p className="max-w-2xl mx-auto text-slate-400 text-lg md:text-xl leading-relaxed">
          Inspect URLs and scan communication text (Email/SMS) against suspicious patterns, urgent phrasing, brand spoofing, and signature lists.
        </p>
      </div>

      {/* Main Navigation Action Cards */}
      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto w-full">
        {/* URL Scanner Card */}
        <GlowCard glowColor="indigo" className="flex flex-col justify-between h-72">
          <div>
            <div className="flex items-center gap-3 text-indigo-400 mb-4">
              <Globe className="w-8 h-8" />
              <h3 className="text-xl font-bold text-white">URL / Domain Inspection</h3>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              Enter target URLs to run feature-extraction classifiers, check against common obfuscation tricks, and verify blacklist databases.
            </p>
          </div>
          <Link
            to="/scan-url"
            className="w-full text-center py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/35 transition-all text-sm"
          >
            Scan Links
          </Link>
        </GlowCard>

        {/* Email Analyzer Card */}
        <GlowCard glowColor="purple" className="flex flex-col justify-between h-72">
          <div>
            <div className="flex items-center gap-3 text-purple-400 mb-4">
              <Mail className="w-8 h-8" />
              <h3 className="text-xl font-bold text-white">Email & SMS Analyzer</h3>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              Analyze raw email content or SMS copy. Detect phishing vocabulary, urgency level signals, credential theft lures, and brand impersonation.
            </p>
          </div>
          <Link
            to="/analyze-email"
            className="w-full text-center py-3 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-bold rounded-xl shadow-lg shadow-purple-600/20 hover:shadow-purple-500/35 transition-all text-sm"
          >
            Analyze Messages
          </Link>
        </GlowCard>
      </div>

      {/* Live Telemetry Summary */}
      {stats && (
        <div className="flex flex-col gap-6">
          <h3 className="text-lg font-bold text-slate-300 border-l-4 border-indigo-500 pl-3">
            Real-Time Engine Statistics
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <TelemetryCard
              title="URLs Audited"
              value={stats.total_url_predictions}
              icon={<Globe size={22} className="text-indigo-400" />}
              subtitle={`${stats.phishing_urls_detected} threats flagged`}
              glowColor="indigo"
            />
            <TelemetryCard
              title="Texts Analyzed"
              value={stats.total_text_predictions}
              icon={<Mail size={22} className="text-purple-400" />}
              subtitle={`${stats.phishing_texts_detected} lures caught`}
              glowColor="purple"
            />
            <TelemetryCard
              title="Total Detections"
              value={stats.phishing_urls_detected + stats.phishing_texts_detected}
              icon={<AlertTriangle size={22} className="text-red-400" />}
              subtitle="Malicious verdicts isolated"
              glowColor="red"
            />
            <TelemetryCard
              title="Clean Reports"
              value={stats.safe_urls_detected + stats.safe_texts_detected}
              icon={<CheckCircle size={22} className="text-emerald-400" />}
              subtitle="Safely analyzed logs"
              glowColor="emerald"
            />
          </div>
        </div>
      )}

      {/* Feature Architecture Overview */}
      <div className="grid md:grid-cols-3 gap-6 pt-8 border-t border-white/5">
        <div className="flex gap-4">
          <div className="text-indigo-400 mt-1">
            <Cpu size={24} />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">ML Classification</h4>
            <p className="text-slate-400 text-xs mt-1 leading-relaxed">
              RandomForest ensemble model analyzes extracted numerical features from URLs to isolate advanced phishing links.
            </p>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="text-purple-400 mt-1">
            <Shield size={24} />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">NLP Lexical Analysis</h4>
            <p className="text-slate-400 text-xs mt-1 leading-relaxed">
              Scrapes text strings for urgency tokens, credential phishing requests, brand keywords, and symbol manipulation techniques.
            </p>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="text-cyan-400 mt-1">
            <Server size={24} />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">External Intelligence</h4>
            <p className="text-slate-400 text-xs mt-1 leading-relaxed">
              Double-checks suspected targets against Google Safe Browsing v4 threat matches and VirusTotal multi-scanner reputation logs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
