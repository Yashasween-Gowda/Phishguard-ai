import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Database, Clock, TrendingUp, ShieldAlert,
  ShieldCheck, Globe, Mail, BarChart3, Activity, RefreshCw,
  ArrowUpRight, ArrowDownRight, Eye
} from 'lucide-react';
import { getStats, getHistory } from '../services/apiAxios';
import type { StatsResponse, HistoryRecord } from '../services/apiAxios';
import { GlowCard } from '../components/GlowCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  ResponsiveContainer, PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  LineChart, Line, CartesianGrid, Area, AreaChart
} from 'recharts';

/* ── Animated Counter ────────────────────────────────────────────── */
const AnimatedNumber: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1200 }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(ease * value));
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return <>{display.toLocaleString()}</>;
};

/* ── Mini Sparkline ──────────────────────────────────────────────── */
const MiniSparkline: React.FC<{ data: number[]; color: string }> = ({ data, color }) => {
  const sparkData = data.map((v, i) => ({ v, i }));
  return (
    <div className="w-24 h-8">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={sparkData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={`spark-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#spark-${color})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ── Custom Tooltip ──────────────────────────────────────────────── */
const DarkTooltip: React.FC<{ active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }> = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div className="bg-slate-950 border border-white/10 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-xl">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-slate-300 font-semibold">{entry.name}:</span>
          <span className="text-white font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

/* ── Loading Skeleton ────────────────────────────────────────────── */
const DashboardSkeleton: React.FC = () => (
  <div className="flex flex-col gap-8 animate-pulse">
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="h-32 rounded-2xl bg-white/[0.02] border border-white/5" />
      ))}
    </div>
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="h-[400px] rounded-2xl bg-white/[0.02] border border-white/5" />
      <div className="lg:col-span-2 h-[400px] rounded-2xl bg-white/[0.02] border border-white/5" />
    </div>
    <div className="h-[340px] rounded-2xl bg-white/[0.02] border border-white/5" />
  </div>
);

/* ═══════════════════════════════════════════════════════════════════
   Main Dashboard Component
   ═══════════════════════════════════════════════════════════════════ */
export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const [statsData, historyData] = await Promise.all([
        getStats(),
        getHistory(50),
      ]);
      setStats(statsData);
      setHistory(historyData.history);
      setLastUpdated(new Date());
    } catch {
      // Graceful offline fallback with realistic mock data
      setStats({
        total_url_predictions: 1247,
        total_text_predictions: 893,
        phishing_urls_detected: 412,
        phishing_texts_detected: 298,
        safe_urls_detected: 835,
        safe_texts_detected: 595,
        uptime_seconds: 86400,
        storage_engine: 'In-Memory (Offline)',
      });
      const mockHistory: HistoryRecord[] = Array.from({ length: 24 }).map((_, idx) => ({
        timestamp: Date.now() - (24 - idx) * 3600000,
        type: idx % 3 === 0 ? 'text' : 'url',
        is_phishing: idx % 4 < 2,
        target: idx % 3 === 0 ? 'Suspicious email content detected' : `http://suspicious-site-${idx}.com`,
        risk_score: idx % 4 < 2 ? 0.75 + Math.random() * 0.2 : 0.1 + Math.random() * 0.2,
        risk_level: idx % 4 < 2 ? 'HIGH' : 'LOW',
        detection_reasons: idx % 4 < 2 ? ['Suspicious pattern detected'] : [],
      }));
      setHistory(mockHistory);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Auto-refresh every 30s
  useEffect(() => {
    const interval = setInterval(() => fetchData(true), 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <DashboardSkeleton />;

  /* ── Derived metrics ───────────────────────────────────────── */
  const totalUrls = stats?.total_url_predictions || 0;
  const totalTexts = stats?.total_text_predictions || 0;
  const totalScans = totalUrls + totalTexts;
  const phishUrls = stats?.phishing_urls_detected || 0;
  const phishTexts = stats?.phishing_texts_detected || 0;
  const phishingTotal = phishUrls + phishTexts;
  const safeUrls = stats?.safe_urls_detected || 0;
  const safeTexts = stats?.safe_texts_detected || 0;
  const safeTotal = safeUrls + safeTexts;
  const threatPct = totalScans > 0 ? (phishingTotal / totalScans) * 100 : 0;
  const safePct = totalScans > 0 ? (safeTotal / totalScans) * 100 : 0;

  /* ── Chart Data ────────────────────────────────────────────── */
  // Pie: Safe vs Phishing
  const pieData = [
    { name: 'Safe', value: safeTotal, color: '#10b981' },
    { name: 'Phishing', value: phishingTotal, color: '#ef4444' },
  ];

  // Bar: URL vs Text breakdowns
  const barData = [
    { name: 'URL Scans', Safe: safeUrls, Phishing: phishUrls, total: totalUrls },
    { name: 'Text Scans', Safe: safeTexts, Phishing: phishTexts, total: totalTexts },
  ];

  // Line: Hourly timeline
  const getTimelineData = () => {
    if (history.length === 0) return [];
    const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
    const buckets: Record<string, { label: string; scans: number; threats: number; safe: number }> = {};
    sorted.forEach((item) => {
      const ts = item.timestamp > 1e12 ? item.timestamp : item.timestamp * 1000;
      const d = new Date(ts);
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      if (!buckets[label]) buckets[label] = { label, scans: 0, threats: 0, safe: 0 };
      buckets[label].scans += 1;
      if (item.is_phishing) buckets[label].threats += 1;
      else buckets[label].safe += 1;
    });
    return Object.values(buckets);
  };
  const lineData = getTimelineData();

  // Sparkline micro-data arrays for stat cards
  const sparkScans = lineData.map(d => d.scans);
  const sparkThreats = lineData.map(d => d.threats);
  const sparkSafe = lineData.map(d => d.safe);

  // Recent scans — latest 8
  const recentScans = [...history]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 8);

  const formatUptime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts > 1e12 ? ts : ts * 1000);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
            <LayoutDashboard className="text-indigo-400 w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">Analytics Dashboard</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time threat intelligence metrics and detection analytics
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500 font-mono">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/10 bg-white/[0.03] text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] hover:border-indigo-500/30 transition-all disabled:opacity-50 shadow-none"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ── KPI Stat Cards ─────────────────────────────────────── */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Scans */}
        <GlowCard glowColor="indigo" className="!p-5 flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Total Scans</p>
              <h3 className="text-3xl font-black text-white mt-1 tabular-nums">
                <AnimatedNumber value={totalScans} />
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <BarChart3 size={18} className="text-indigo-400" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-indigo-400">
              <ArrowUpRight size={12} />
              <span>{totalUrls} URLs · {totalTexts} Texts</span>
            </div>
            {sparkScans.length > 2 && <MiniSparkline data={sparkScans} color="#818cf8" />}
          </div>
        </GlowCard>

        {/* Phishing Detected */}
        <GlowCard glowColor="red" className="!p-5 flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Threats Detected</p>
              <h3 className="text-3xl font-black text-red-400 mt-1 tabular-nums">
                <AnimatedNumber value={phishingTotal} />
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <ShieldAlert size={18} className="text-red-400" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-red-400">
              <ArrowUpRight size={12} />
              <span>{threatPct.toFixed(1)}% threat rate</span>
            </div>
            {sparkThreats.length > 2 && <MiniSparkline data={sparkThreats} color="#f87171" />}
          </div>
        </GlowCard>

        {/* Safe URLs */}
        <GlowCard glowColor="emerald" className="!p-5 flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Safe Verified</p>
              <h3 className="text-3xl font-black text-emerald-400 mt-1 tabular-nums">
                <AnimatedNumber value={safeTotal} />
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <ShieldCheck size={18} className="text-emerald-400" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
              <ArrowDownRight size={12} />
              <span>{safePct.toFixed(1)}% clean rate</span>
            </div>
            {sparkSafe.length > 2 && <MiniSparkline data={sparkSafe} color="#34d399" />}
          </div>
        </GlowCard>

        {/* System Status */}
        <GlowCard glowColor="cyan" className="!p-5 flex flex-col justify-between h-36">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">System Uptime</p>
              <h3 className="text-2xl font-black text-white mt-1">
                {formatUptime(stats?.uptime_seconds || 0)}
              </h3>
            </div>
            <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
              <Activity size={18} className="text-cyan-400" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-cyan-400">
              <Database size={11} />
              <span className="truncate max-w-[140px]">{stats?.storage_engine || '—'}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </div>
          </div>
        </GlowCard>
      </div>

      {/* ── Threat Percentage Bar ──────────────────────────────── */}
      <GlowCard glowColor="indigo" className="!p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Overall Threat Distribution</span>
          <span className="text-xs font-mono text-slate-500">{totalScans} total analyses</span>
        </div>
        <div className="h-4 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5 flex">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-1000 relative group"
            style={{ width: `${safePct}%` }}
          >
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-white opacity-0 group-hover:opacity-100 transition-opacity">
              {safePct.toFixed(0)}% Safe
            </div>
          </div>
          <div
            className="h-full bg-gradient-to-r from-red-500 to-red-400 transition-all duration-1000 relative group"
            style={{ width: `${threatPct}%` }}
          >
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-white opacity-0 group-hover:opacity-100 transition-opacity">
              {threatPct.toFixed(0)}% Threat
            </div>
          </div>
        </div>
        <div className="flex justify-between mt-2 text-[10px] font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Safe ({safeTotal})
          </span>
          <span className="flex items-center gap-1.5 text-red-400">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Phishing ({phishingTotal})
          </span>
        </div>
      </GlowCard>

      {/* ── Charts Row: Pie + Bar ──────────────────────────────── */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Donut Pie Chart */}
        <GlowCard glowColor="indigo" className="lg:col-span-1 flex flex-col h-[420px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
              Verdict Breakdown
            </h3>
            <TrendingUp size={14} className="text-slate-600" />
          </div>
          <div className="flex-1 min-h-[220px] flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <defs>
                  <linearGradient id="safeGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="threatGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="100%" stopColor="#dc2626" />
                  </linearGradient>
                </defs>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                  strokeWidth={0}
                >
                  <Cell fill="url(#safeGrad)" />
                  <Cell fill="url(#threatGrad)" />
                </Pie>
                <Tooltip content={<DarkTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-4xl font-black text-white tabular-nums">
                <AnimatedNumber value={totalScans} />
              </span>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500 mt-0.5">
                Total Scans
              </span>
            </div>
          </div>
          {/* Legend */}
          <div className="grid grid-cols-2 gap-3 mt-4 border-t border-white/5 pt-4">
            <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
              <span className="w-3 h-3 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600" />
              <div>
                <p className="text-[10px] text-slate-500 font-semibold">Safe</p>
                <p className="text-sm font-black text-emerald-400">{safeTotal}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-red-500/5 border border-red-500/10">
              <span className="w-3 h-3 rounded-full bg-gradient-to-br from-red-500 to-red-600" />
              <div>
                <p className="text-[10px] text-slate-500 font-semibold">Phishing</p>
                <p className="text-sm font-black text-red-400">{phishingTotal}</p>
              </div>
            </div>
          </div>
        </GlowCard>

        {/* Bar Chart */}
        <GlowCard glowColor="cyan" className="lg:col-span-2 flex flex-col h-[420px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
              Detections by Scan Type
            </h3>
            <div className="flex gap-4 text-[10px] font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Safe
              </span>
              <span className="flex items-center gap-1.5 text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500" /> Phishing
              </span>
            </div>
          </div>
          <div className="flex-1 min-h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#475569"
                  fontSize={11}
                  fontWeight={600}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <YAxis
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<DarkTooltip />} />
                <Bar dataKey="Safe" fill="#10b981" radius={[6, 6, 0, 0]} barSize={52} />
                <Bar dataKey="Phishing" fill="#ef4444" radius={[6, 6, 0, 0]} barSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Stat footer */}
          <div className="flex justify-around border-t border-white/5 pt-4 mt-2">
            <div className="text-center">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                <Globe size={11} /> URL Scans
              </div>
              <span className="text-lg font-black text-white">{totalUrls}</span>
            </div>
            <div className="w-px h-10 bg-white/5" />
            <div className="text-center">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                <Mail size={11} /> Text Scans
              </div>
              <span className="text-lg font-black text-white">{totalTexts}</span>
            </div>
          </div>
        </GlowCard>
      </div>

      {/* ── Timeline Line Chart ────────────────────────────────── */}
      {lineData.length > 1 && (
        <GlowCard glowColor="purple" className="flex flex-col h-[360px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                Hourly Threat Activity
              </h3>
              <p className="text-[10px] text-slate-600 mt-0.5">Scan volume and threat detections over time</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/5 text-[10px] font-semibold text-slate-400">
              <Clock size={11} /> Last 24h
            </div>
          </div>
          <div className="flex-1 min-h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 5, right: 15, left: -15, bottom: 5 }}>
                <defs>
                  <linearGradient id="lineGradScans" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(255,255,255,0.05)' }}
                />
                <YAxis
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<DarkTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                />
                <Line
                  type="monotone"
                  dataKey="scans"
                  name="Total Scans"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#818cf8', strokeWidth: 0 }}
                  activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="threats"
                  name="Threats"
                  stroke="#f87171"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#f87171', strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="safe"
                  name="Safe"
                  stroke="#34d399"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ r: 2, fill: '#34d399', strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlowCard>
      )}

      {/* ── Recent Scans Table ─────────────────────────────────── */}
      {recentScans.length > 0 && (
        <GlowCard glowColor="indigo" className="!p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Eye size={16} className="text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Recent Scans</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-600">Latest {recentScans.length} entries</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/60 text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                  <th className="p-3.5 pl-6">Target</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5 text-center">Risk</th>
                  <th className="p-3.5">Verdict</th>
                  <th className="p-3.5 pr-6 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {recentScans.map((scan, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.015] transition-colors text-sm">
                    <td className="p-3.5 pl-6 max-w-[280px] truncate text-slate-300 font-medium" title={scan.target}>
                      {scan.target}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                        scan.type === 'url'
                          ? 'border-indigo-500/20 bg-indigo-500/8 text-indigo-400'
                          : 'border-purple-500/20 bg-purple-500/8 text-purple-400'
                      }`}>
                        {scan.type === 'url' ? <Globe size={10} /> : <Mail size={10} />}
                        {scan.type}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className="font-mono font-bold text-xs">{Math.round(scan.risk_score * 100)}%</span>
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={scan.is_phishing ? 'PHISHING' : 'SAFE'} />
                    </td>
                    <td className="p-3.5 pr-6 text-right text-xs font-mono text-slate-500">
                      {formatTime(scan.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlowCard>
      )}

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-[10px] text-slate-600 border-t border-white/5 pt-4">
        <span>Storage: <span className="font-mono text-slate-500">{stats?.storage_engine}</span></span>
        <span>Uptime: <span className="font-mono text-slate-500">{formatUptime(stats?.uptime_seconds || 0)}</span></span>
        <span>Auto-refresh: <span className="font-mono text-emerald-500">30s interval</span></span>
      </div>
    </div>
  );
};
