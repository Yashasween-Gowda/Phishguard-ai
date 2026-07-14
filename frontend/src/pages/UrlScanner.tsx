import React, { useState, useEffect, useRef } from 'react';
import { Globe, CheckCircle, ShieldAlert, ShieldCheck, Brain, Fingerprint, Search, AlertTriangle, Info, Zap, Lock, Unlock, ExternalLink } from 'lucide-react';
import { scanUrl } from '../services/apiAxios';
import type { ScanResult } from '../services/api';
import { GlowCard } from '../components/GlowCard';
import { StatusBadge } from '../components/StatusBadge';

/* ── Animated Radial Threat Gauge ────────────────────────────────── */
const ThreatGauge: React.FC<{ score: number; isPh: boolean }> = ({ score, isPh }) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.round(score * 100);

  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const duration = 1200;
    const animate = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // ease-out cubic
      const ease = 1 - Math.pow(1 - t, 3);
      setAnimatedScore(Math.round(ease * pct));
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [pct]);

  const dashOffset = circumference - (animatedScore / 100) * circumference;

  const getColor = () => {
    if (animatedScore >= 70) return { stroke: '#ef4444', shadow: 'rgba(239,68,68,0.3)' };
    if (animatedScore >= 40) return { stroke: '#f59e0b', shadow: 'rgba(245,158,11,0.3)' };
    return { stroke: '#10b981', shadow: 'rgba(16,185,129,0.3)' };
  };
  const colors = getColor();

  return (
    <div className="relative flex items-center justify-center w-52 h-52">
      {/* Ambient glow */}
      <div
        className="absolute inset-4 rounded-full blur-2xl opacity-40 transition-all duration-1000"
        style={{ backgroundColor: colors.stroke }}
      />
      <svg className="transform -rotate-90" width="208" height="208" viewBox="0 0 208 208">
        {/* Track */}
        <circle cx="104" cy="104" r={radius} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" />
        {/* Progress arc */}
        <circle
          cx="104" cy="104" r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 1.2s cubic-bezier(0.16,1,0.3,1)',
            filter: `drop-shadow(0 0 8px ${colors.shadow})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-black tabular-nums" style={{ color: colors.stroke }}>
          {animatedScore}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">
          Threat Score
        </span>
        <span className={`mt-2 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
          isPh
            ? 'border-red-500/30 bg-red-500/10 text-red-400'
            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
        }`}>
          {isPh ? '⚠ PHISHING' : '✓ SAFE'}
        </span>
      </div>
    </div>
  );
};

/* ── Skeleton shimmer for loading state ──────────────────────────── */
const ScanSkeleton: React.FC = () => (
  <div className="flex flex-col gap-8 animate-pulse">
    <div className="grid sm:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-28 rounded-2xl bg-white/[0.02] border border-white/5" />
      ))}
    </div>
    <div className="flex items-center justify-center py-8">
      <div className="w-52 h-52 rounded-full border-4 border-white/5 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-indigo-500/40 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    </div>
    <div className="h-24 rounded-2xl bg-white/[0.02] border border-white/5" />
    <div className="h-48 rounded-2xl bg-white/[0.02] border border-white/5" />
  </div>
);

/* ── Main URL Scanner Page ───────────────────────────────────────── */
export const UrlScanner: React.FC = () => {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanTime, setScanTime] = useState<number>(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    const t0 = performance.now();
    try {
      const data = await scanUrl(urlInput.trim());
      setScanTime(Math.round(performance.now() - t0));
      setResult(data);
      // Smooth-scroll results into view
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred during URL inspection.';
      setError(message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'HIGH': return 'text-red-400';
      case 'MEDIUM': return 'text-amber-400';
      default: return 'text-emerald-400';
    }
  };

  const getRiskBgClasses = (level: string) => {
    switch (level.toUpperCase()) {
      case 'HIGH': return 'border-red-500/20 bg-red-500/5';
      case 'MEDIUM': return 'border-amber-500/20 bg-amber-500/5';
      default: return 'border-emerald-500/20 bg-emerald-500/5';
    }
  };

  const getSeverityBg = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'bg-red-950/40 text-red-400 border-red-500/20';
      case 'high': return 'bg-red-950/20 text-red-400 border-red-500/10';
      case 'medium': return 'bg-amber-950/20 text-amber-400 border-amber-500/10';
      default: return 'bg-blue-950/20 text-blue-400 border-blue-500/10';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return <ShieldAlert size={16} className="text-red-500" />;
      case 'high': return <AlertTriangle size={16} className="text-red-400" />;
      case 'medium': return <AlertTriangle size={16} className="text-amber-400" />;
      default: return <Info size={16} className="text-blue-400" />;
    }
  };

  return (
    <div className="flex flex-col gap-10">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="border-b border-white/5 pb-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
            <Globe className="text-indigo-400 w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">URL Inspection Scanner</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Submit domains and links for multi-layered analysis via ML classifiers, lexical heuristics, and external threat intelligence.
            </p>
          </div>
        </div>
      </div>

      {/* ── Input Section ───────────────────────────────────────── */}
      <GlowCard glowColor="indigo">
        <form onSubmit={handleInspect} className="w-full">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label htmlFor="url-input" className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Search size={12} /> Target URL Address
              </label>
              {result && (
                <span className="text-[10px] font-mono text-slate-500">
                  Last scan: {scanTime}ms
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  id="url-input"
                  type="text"
                  placeholder="Enter URL to inspect (e.g. http://secure-paypal-login-update.com)..."
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  disabled={loading}
                  className="w-full px-4 py-3.5 rounded-xl border border-white/10 bg-slate-950/60 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors font-mono pr-12"
                />
                {urlInput && (
                  <button
                    type="button"
                    onClick={() => { setUrlInput(''); setResult(null); setError(null); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs bg-transparent border-none shadow-none p-1"
                  >
                    ✕
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-500/30 transition-all text-sm shrink-0 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    Inspect URL
                  </>
                )}
              </button>
            </div>
            {/* Quick-fill sample URLs */}
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">Quick Tests:</span>
              {[
                'http://paypa1-secure-login.com/verify',
                'http://192.168.1.1/admin/login.php',
                'https://www.google.com',
              ].map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setUrlInput(sample)}
                  disabled={loading}
                  className="px-2.5 py-1 rounded-lg border border-white/5 bg-white/[0.02] text-[10px] font-mono text-slate-500 hover:text-indigo-400 hover:border-indigo-500/20 hover:bg-indigo-500/5 transition-all disabled:opacity-40 shadow-none"
                >
                  {sample.length > 35 ? sample.slice(0, 35) + '…' : sample}
                </button>
              ))}
            </div>
          </div>
        </form>
      </GlowCard>

      {/* ── Error Banner ────────────────────────────────────────── */}
      {error && (
        <div className="flex justify-between items-center bg-red-950/30 border border-red-500/20 text-red-300 p-4 rounded-xl text-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 underline font-semibold text-xs bg-transparent border-none shadow-none p-0">
            Dismiss
          </button>
        </div>
      )}

      {/* ── Loading Skeleton ────────────────────────────────────── */}
      {loading && <ScanSkeleton />}

      {/* ── Results ─────────────────────────────────────────────── */}
      {result && !loading && (
        <div ref={resultsRef} className="flex flex-col gap-10">

          {/* ── 1. Primary Verdict + Gauge ──────────────────────── */}
          <div className={`rounded-2xl border p-6 sm:p-8 ${getRiskBgClasses(result.risk_level)} transition-all`}>
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Threat gauge */}
              <ThreatGauge score={result.threat_score} isPh={result.is_phishing} />

              {/* Verdict metrics grid */}
              <div className="flex-1 grid sm:grid-cols-2 gap-4 w-full">
                <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">Prediction</span>
                  <div className="flex items-center gap-2">
                    {result.is_phishing
                      ? <ShieldAlert size={20} className="text-red-400" />
                      : <ShieldCheck size={20} className="text-emerald-400" />
                    }
                    <span className={`text-xl font-black ${result.is_phishing ? 'text-red-400' : 'text-emerald-400'}`}>
                      {result.prediction.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">Risk Level</span>
                  <span className={`text-xl font-black ${getRiskColor(result.risk_level)}`}>
                    {result.risk_level}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">AI Confidence</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black text-white">{Math.round(result.confidence * 100)}%</span>
                    <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-1000"
                        style={{ width: `${result.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-1">Extracted Domain</span>
                  <span className="text-sm font-mono text-slate-300 select-all break-all">
                    {result.domain || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ── 2. Explainable AI Section ───────────────────────── */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <Brain size={18} className="text-purple-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Explainable AI — Why This Verdict?</h3>
                <p className="text-[11px] text-slate-500">The model's decision explained through feature importance and heuristic rule triggers.</p>
              </div>
            </div>

            {/* Heuristics flags */}
            {result.heuristics_flags && result.heuristics_flags.length > 0 && (
              <GlowCard glowColor="purple" className="!p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Fingerprint size={16} className="text-purple-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-300">Heuristic Rule Triggers</span>
                  <span className="ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-400">
                    {result.heuristics_flags.length} Flags
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.heuristics_flags.map((flag, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-lg border border-purple-500/15 bg-purple-500/5 text-purple-300 text-xs font-semibold transition-all hover:border-purple-500/30 hover:bg-purple-500/10"
                    >
                      ⚡ {flag}
                    </span>
                  ))}
                </div>
              </GlowCard>
            )}

            {/* Explainable reasons */}
            {result.explainable_reasons && result.explainable_reasons.length > 0 && (
              <GlowCard glowColor="cyan" className="!p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Info size={16} className="text-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">Detection Reasoning</span>
                </div>
                <div className="flex flex-col gap-2.5">
                  {result.explainable_reasons.map((reason, idx) => (
                    <div
                      key={idx}
                      className="reason-item flex items-start gap-3 p-3 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10 transition-all"
                    >
                      <span className="text-[10px] font-extrabold text-cyan-500 bg-cyan-500/10 border border-cyan-500/20 rounded-full w-5 h-5 flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-slate-300 leading-relaxed">{reason}</span>
                    </div>
                  ))}
                </div>
              </GlowCard>
            )}

            {/* Safe message when no heuristics or reasons */}
            {(!result.heuristics_flags || result.heuristics_flags.length === 0) &&
             (!result.explainable_reasons || result.explainable_reasons.length === 0) && (
              <div className="bg-emerald-950/15 border border-emerald-500/20 text-emerald-400 p-5 rounded-2xl flex items-center gap-3">
                <CheckCircle size={20} className="shrink-0" />
                <div className="text-sm">
                  <strong>Clean Analysis:</strong> The AI did not detect any heuristic triggers or suspicious behavioral patterns for this URL.
                </div>
              </div>
            )}
          </div>

          {/* ── 3. Suspicious Indicators ────────────────────────── */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <Fingerprint size={18} className="text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Suspicious URL Indicators</h3>
                <p className="text-[11px] text-slate-500">Feature-level evidence extracted from the URL structure.</p>
              </div>
            </div>

            {result.suspicious_indicators && result.suspicious_indicators.length > 0 ? (
              <div className="grid gap-3">
                {result.suspicious_indicators.map((ind, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border flex items-start sm:items-center justify-between gap-3 transition-all hover:translate-x-1 ${getSeverityBg(ind.severity)}`}
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {getSeverityIcon(ind.severity)}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 min-w-0">
                        <span className="text-sm font-bold">{ind.indicator}</span>
                        <span className="text-[11px] text-slate-500 font-mono truncate">
                          ({ind.feature} = {ind.value})
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={ind.severity} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-emerald-950/15 border border-emerald-500/20 text-emerald-400 p-5 rounded-2xl flex items-center gap-3">
                <CheckCircle size={20} className="shrink-0" />
                <div className="text-sm">
                  <strong>Clean Structure:</strong> No suspicious patterns detected in this URL's lexical composition, subdomain structure, or encoding.
                </div>
              </div>
            )}
          </div>

          {/* ── 4. External Threat Intelligence ─────────────────── */}
          {result.external_intel && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                  <ExternalLink size={18} className="text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">API Verification Results</h3>
                  <p className="text-[11px] text-slate-500">Cross-referenced against external threat databases and reputation feeds.</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Google Safe Browsing */}
                <div className={`intel-card ${
                  result.external_intel.google_safe_browsing?.is_threat
                    ? 'threat' : result.external_intel.google_safe_browsing ? 'clean' : ''
                }`}>
                  <div className="intel-header">
                    <span className="intel-title">
                      <Lock size={16} className="text-cyan-400" /> Google Safe Browsing
                    </span>
                    {result.external_intel.google_safe_browsing ? (
                      <span className={`intel-badge ${
                        result.external_intel.google_safe_browsing.is_threat ? 'badge-threat' : 'badge-clean'
                      }`}>
                        {result.external_intel.google_safe_browsing.is_threat ? 'Blacklisted' : 'Clean'}
                      </span>
                    ) : (
                      <span className="intel-badge badge-skipped">No API Key</span>
                    )}
                  </div>

                  <div className="intel-body">
                    {result.external_intel.google_safe_browsing ? (
                      result.external_intel.google_safe_browsing.is_threat ? (
                        <div>
                          <p className="mb-2">This URL has been flagged by Google's threat database:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {result.external_intel.google_safe_browsing.threat_types.map((t, idx) => (
                              <span key={idx} className="bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 rounded text-[10px] text-red-400 font-bold uppercase">
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        "No listing found on Google's threat databases. This domain is not currently reported as deceptive or containing malware."
                      )
                    ) : (
                      "Google Safe Browsing is unavailable. Set GOOGLE_SAFE_BROWSING_API_KEY in the backend .env to enable."
                    )}
                  </div>

                  <div className="intel-footer">
                    <span>Lookup Method</span>
                    {result.external_intel.google_safe_browsing ? (
                      <span>{result.external_intel.google_safe_browsing.cached ? '⚡ Cached' : '🌐 Live API v4'}</span>
                    ) : <span>—</span>}
                  </div>
                </div>

                {/* VirusTotal */}
                <div className={`intel-card ${
                  result.external_intel.virustotal?.malicious_count && result.external_intel.virustotal.malicious_count > 0
                    ? 'threat'
                    : result.external_intel.virustotal && !result.external_intel.virustotal.skipped ? 'clean' : ''
                }`}>
                  <div className="intel-header">
                    <span className="intel-title">
                      <Unlock size={16} className="text-purple-400" /> VirusTotal Reputation
                    </span>
                    {result.external_intel.virustotal ? (
                      result.external_intel.virustotal.skipped ? (
                        <span className="intel-badge badge-skipped">Skipped</span>
                      ) : result.external_intel.virustotal.no_report ? (
                        <span className="intel-badge badge-clean">New URL</span>
                      ) : (
                        <span className={`intel-badge ${
                          result.external_intel.virustotal.malicious_count > 0 ? 'badge-threat' : 'badge-clean'
                        }`}>
                          {result.external_intel.virustotal.malicious_count > 0
                            ? `${result.external_intel.virustotal.malicious_count} Detections`
                            : 'Clean'}
                        </span>
                      )
                    ) : (
                      <span className="intel-badge badge-skipped">No API Key</span>
                    )}
                  </div>

                  <div className="intel-body">
                    {result.external_intel.virustotal ? (
                      result.external_intel.virustotal.skipped ? (
                        `VT check bypassed. ${result.external_intel.virustotal.reason || 'ML confidence below 70% threshold — free-tier quota preserved.'}`
                      ) : result.external_intel.virustotal.no_report ? (
                        "VirusTotal has no report for this URL. The domain has never been scanned on VT."
                      ) : (
                        <div>
                          <div className="mb-2 font-semibold text-slate-300">
                            {result.external_intel.virustotal.malicious_count} / {result.external_intel.virustotal.total_scanners} AV engines flagged this URL
                          </div>
                          <div className="intel-progress-track">
                            <div
                              className={`intel-progress-bar ${
                                result.external_intel.virustotal.malicious_count > 0 ? 'bg-red-500' : 'bg-emerald-400'
                              }`}
                              style={{ width: `${Math.max(result.external_intel.virustotal.detection_ratio * 100, 2)}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1">
                            Detection ratio: {(result.external_intel.virustotal.detection_ratio * 100).toFixed(1)}%
                          </div>
                        </div>
                      )
                    ) : (
                      "VirusTotal is unavailable. Set VIRUSTOTAL_API_KEY in the backend .env to enable reputation queries."
                    )}
                  </div>

                  <div className="intel-footer">
                    <span>Community Score</span>
                    {result.external_intel.virustotal && !result.external_intel.virustotal.skipped ? (
                      <span>{result.external_intel.virustotal.community_score}</span>
                    ) : <span>—</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── 5. Footer Metadata ──────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[11px] text-slate-600 border-t border-white/5 pt-4">
            <span>Classifier: <span className="font-mono text-slate-400">{result.model_version}</span></span>
            <span>Response Time: <span className="font-mono text-slate-400">{scanTime}ms</span></span>
            <span>Inspected URL: <span className="font-mono text-slate-400 select-all">{result.url || urlInput}</span></span>
          </div>
        </div>
      )}
    </div>
  );
};
