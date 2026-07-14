import React, { useState } from 'react';
import { Mail, AlertTriangle, Info, Sparkles } from 'lucide-react';
import { scanText } from '../services/apiAxios';
import type { ScanResult, CategoryBreakdownItem } from '../services/api';
import { GlowCard } from '../components/GlowCard';

const TEXT_PRESETS = [
  {
    label: '🎣 PayPal Phish',
    text: 'Dear customer, your PayPal account has been suspended due to suspicious activity. You must verify your identity within 24 hours or your account will be permanently closed. Click here to restore access: http://paypa1-secure-login.com/verify?id=8472 Enter your password and security questions immediately to avoid termination.',
  },
  {
    label: '📦 Delivery Scam SMS',
    text: 'USPS: Your package could not be delivered. Confirm your shipping address to reschedule delivery: bit.ly/3xR7kM2 Reply STOP to opt out. Text 45612 for help.',
  },
  {
    label: '💰 Prize Scam',
    text: 'Congratulations! You are the winner of a $5,000 Amazon gift card! Claim now by clicking the link below and entering your credit card details for verification. This offer expires within 2 hours. Act now! http://amaz0n-rewards.com/claim',
  },
  {
    label: '✅ Safe Email',
    text: 'Hi team, the quarterly review meeting has been moved to 3pm tomorrow in Conference Room B. Please update your calendars and bring your project status reports. Let me know if you have any questions. Thanks, Sarah.',
  },
];

const CATEGORY_COLORS: Record<string, { bar: string; bg: string; border: string; text: string }> = {
  urgency:             { bar: 'bg-gradient-to-r from-amber-500 to-red-500', bg: 'bg-amber-500/5', border: 'border-amber-500/20', text: 'text-amber-300' },
  credential_theft:    { bar: 'bg-gradient-to-r from-red-500 to-red-600', bg: 'bg-red-500/5',  border: 'border-red-500/20',  text: 'text-red-300' },
  financial_lure:      { bar: 'bg-gradient-to-r from-emerald-500 to-amber-500', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', text: 'text-emerald-300' },
  call_to_action:      { bar: 'bg-gradient-to-r from-blue-500 to-indigo-500', bg: 'bg-blue-500/5', border: 'border-blue-500/20', text: 'text-blue-300' },
  brand_impersonation: { bar: 'bg-gradient-to-r from-amber-500 to-amber-600', bg: 'bg-amber-500/5', border: 'border-amber-500/20', text: 'text-amber-300' },
  obfuscation:         { bar: 'bg-gradient-to-r from-purple-500 to-fuchsia-500', bg: 'bg-purple-500/5', border: 'border-purple-500/20', text: 'text-purple-300' },
  sms_specific:        { bar: 'bg-gradient-to-r from-cyan-500 to-sky-600', bg: 'bg-cyan-500/5',  border: 'border-cyan-500/20',  text: 'text-cyan-300' },
};

const DEFAULT_CAT_COLOR = { bar: 'bg-gradient-to-r from-indigo-500 to-purple-500', bg: 'bg-indigo-500/5', border: 'border-indigo-500/20', text: 'text-indigo-300' };

export const EmailAnalyzer: React.FC = () => {
  const [textInput, setTextInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const handleAnalyze = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToScan = customText || textInput;
    if (!textToScan.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const data = await scanText(textToScan.trim());
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during text analysis.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePreset = (text: string) => {
    setTextInput(text);
    handleAnalyze(undefined, text);
  };

  const getHeatmapSegments = () => {
    if (!result?.category_breakdown) return [];
    const triggered = Object.entries(result.category_breakdown)
      .filter(([, v]) => v.triggered)
      .sort(([, a], [, b]) => b.score_contribution - a.score_contribution);
    const total = triggered.reduce((s, [, v]) => s + v.score_contribution, 0);
    if (total === 0) return [];
    return triggered.map(([catId, v]) => ({
      catId,
      label: v.label,
      icon: v.icon,
      pct: (v.score_contribution / total) * 100,
      color: CATEGORY_COLORS[catId] || DEFAULT_CAT_COLOR,
    }));
  };

  const getRiskColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'HIGH': return 'text-red-400';
      case 'MEDIUM': return 'text-amber-400';
      default: return 'text-emerald-400';
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <Mail className="text-purple-400" /> Email & SMS Threat Analyzer
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Paste communication text contents below to parse phishing lures, call-to-actions, credential harvest triggers, and suspicious keywords.
        </p>
      </div>

      <GlowCard glowColor="purple">
        <form onSubmit={handleAnalyze} className="w-full flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="text-input" className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Email / SMS Text Copy
            </label>
            <textarea
              id="text-input"
              rows={6}
              placeholder="Paste raw email copy, suspicious SMS lure text or message contents here..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              disabled={loading}
              className="w-full px-4 py-3.5 rounded-xl border border-white/10 bg-slate-950/60 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-purple-500 transition-colors resize-y font-mono leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-slate-500">Quick Test Presets:</span>
              {TEXT_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePreset(preset.text)}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg border border-white/5 bg-white/5 text-slate-400 hover:text-white hover:bg-indigo-500/10 hover:border-indigo-500/20 text-xs font-semibold transition-all disabled:opacity-50"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || !textInput.trim()}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-xl shadow-lg transition-all text-sm shrink-0 flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Analyzing Content...
                </>
              ) : (
                'Analyze Text'
              )}
            </button>
          </div>
        </form>
      </GlowCard>

      {error && (
        <div className="flex justify-between items-center bg-red-950/30 border border-red-500/20 text-red-300 p-4 rounded-xl text-sm">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 underline font-semibold text-xs">
            Dismiss
          </button>
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-10 animate-fade-in">
          {/* Risk Metrics Cards */}
          <div className="grid sm:grid-cols-3 gap-6">
            <GlowCard glowColor={result.is_phishing ? 'red' : 'emerald'} className="flex flex-col items-center justify-center text-center p-6 h-28">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Content Verdict</span>
              <strong className={`text-2xl font-black ${result.is_phishing ? 'text-red-500' : 'text-emerald-400'}`}>
                {result.prediction.toUpperCase()}
              </strong>
            </GlowCard>

            <GlowCard glowColor={result.is_phishing ? 'red' : 'emerald'} className="flex flex-col items-center justify-center text-center p-6 h-28">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Threat Confidence</span>
              <strong className={`text-2xl font-black ${getRiskColor(result.risk_level)}`}>
                {Math.round(result.confidence * 100)}%
              </strong>
            </GlowCard>

            <GlowCard glowColor={result.is_phishing ? 'red' : 'emerald'} className="flex flex-col items-center justify-center text-center p-6 h-28">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Combined Severity</span>
              <strong className={`text-2xl font-black ${getRiskColor(result.risk_level)}`}>
                {result.risk_level}
              </strong>
            </GlowCard>
          </div>

          {/* Heatmap composition segments */}
          {getHeatmapSegments().length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                📊 Threat Composition Heatmap
              </h3>
              <div className="h-4 w-full bg-slate-950 rounded-full overflow-hidden border border-white/5 flex">
                {getHeatmapSegments().map((seg, idx) => (
                  <div
                    key={idx}
                    className={`h-full ${seg.color.bar} transition-all duration-1000`}
                    style={{ width: `${seg.pct}%` }}
                    title={`${seg.icon} ${seg.label}: ${Math.round(seg.pct)}%`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 mt-1">
                {getHeatmapSegments().map((seg, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                    <span className={`w-2.5 h-2.5 rounded-full ${seg.color.bar}`} />
                    <span>{seg.icon} {seg.label} ({Math.round(seg.pct)}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Triggered Brand Spoof Banners */}
          {result.detected_brands && result.detected_brands.length > 0 && (
            <div className="p-5 rounded-2xl border border-amber-500/20 bg-amber-500/5 flex gap-4 items-start animate-fade-in">
              <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={20} />
              <div>
                <h4 className="font-bold text-amber-300 text-sm">Brand Impersonation Triggers</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  The text references well-known companies. Phishers frequently imitate these brands to gain user confidence.
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {result.detected_brands.map((brand, idx) => (
                    <span key={idx} className="bg-amber-500/10 border border-amber-500/20 text-amber-300 px-3 py-1 rounded-full text-xs font-semibold">
                      ⚠️ {brand}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Obfuscation alert banner */}
          {result.obfuscation_techniques && result.obfuscation_techniques.length > 0 && (
            <div className="p-5 rounded-2xl border border-purple-500/20 bg-purple-500/5 flex gap-4 items-start animate-fade-in">
              <Sparkles className="text-purple-400 shrink-0 mt-0.5" size={20} />
              <div>
                <h4 className="font-bold text-purple-300 text-sm">Obfuscation & Bypass Patterns</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Character manipulation or encoding techniques were found, which are typically used to slip past basic filters.
                </p>
                <div className="flex flex-col gap-1.5 mt-3">
                  {result.obfuscation_techniques.map((tech, idx) => (
                    <div key={idx} className="text-xs text-purple-300 flex items-center gap-2 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                      {tech}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Main Category Breakdown Grid */}
          {result.category_breakdown && (
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                Category Risk Breakdown
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {Object.entries(result.category_breakdown)
                  .sort(([, a], [, b]) => b.score_contribution - a.score_contribution)
                  .map(([catId, cat]: [string, CategoryBreakdownItem]) => {
                    const color = CATEGORY_COLORS[catId] || DEFAULT_CAT_COLOR;
                    const maxWeight = 0.45;
                    const barPct = Math.min(100, (cat.score_contribution / maxWeight) * 100);

                    return (
                      <div
                        key={catId}
                        className={`p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${
                          cat.triggered 
                            ? `${color.bg} ${color.border}` 
                            : 'border-white/5 bg-slate-900/10'
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <span className={`text-sm font-bold flex items-center gap-1.5 ${cat.triggered ? color.text : 'text-slate-500'}`}>
                              {cat.icon} {cat.label}
                            </span>
                            {cat.triggered && (
                              <span className="text-[10px] font-extrabold uppercase border border-red-500/30 bg-red-500/10 text-red-400 px-2 py-0.5 rounded">
                                +{Math.round(cat.score_contribution * 100)}%
                              </span>
                            )}
                          </div>
                          
                          <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden border border-white/5 mb-3">
                            <div 
                              className={`h-full rounded-full ${cat.triggered ? color.bar : 'bg-slate-800'}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>

                        {cat.matched_phrases.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {cat.matched_phrases.slice(0, 4).map((p, i) => (
                              <span key={i} className={`px-2.5 py-0.5 rounded text-[10px] border font-mono ${color.bg} ${color.border} ${color.text}`}>
                                "{p}"
                              </span>
                            ))}
                            {cat.matched_phrases.length > 4 && (
                              <span className="text-[10px] text-slate-500 self-center">
                                +{cat.matched_phrases.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                        {!cat.triggered && (
                          <span className="text-[11px] text-slate-600 font-semibold">
                            ✓ No indicators detected
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Explainable Reasons */}
          {result.explainable_reasons && result.explainable_reasons.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                Reason Diagnostics
              </h3>
              <div className="grid gap-3">
                {result.explainable_reasons.map((reason, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-white/5 bg-slate-900/10 flex gap-3.5 items-start">
                    <Info size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-300 leading-relaxed">{reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Text matches metadata summary */}
          {result.analysis_metadata && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-slate-600 border-t border-white/5 pt-4">
              <span>Classifier Model: <span className="font-mono text-slate-500">{result.model_version}</span></span>
              <span>•</span>
              <span>Scanners Run: <span className="font-mono text-slate-500">{result.analysis_metadata.total_categories} NLP Categories</span></span>
              <span>•</span>
              <span>Triggers Fired: <span className="font-mono text-slate-500">{result.analysis_metadata.categories_triggered}</span></span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
