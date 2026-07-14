import React, { useEffect, useState } from 'react';
import { History, Search, Filter, Calendar, X, Eye, FileCode, CheckCircle2 } from 'lucide-react';
import { getHistory } from '../services/apiAxios';
import type { HistoryRecord } from '../services/apiAxios';
import { GlowCard } from '../components/GlowCard';
import { StatusBadge } from '../components/StatusBadge';

export const ThreatHistory: React.FC = () => {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'URL' | 'TEXT'>('ALL');
  const [verdictFilter, setVerdictFilter] = useState<'ALL' | 'SAFE' | 'PHISHING'>('ALL');
  const [limit, setLimit] = useState(50);

  // Selected item for drawer view
  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);

  const fetchHistoryLogs = async () => {
    setLoading(true);
    try {
      const data = await getHistory(limit);
      setHistory(data.history);
    } catch (err: any) {
      console.error(err);
      // Offline fallback mock history
      setHistory(Array.from({ length: 8 }).map((_, idx) => ({
        _id: `mock-id-${idx}`,
        timestamp: Date.now() - idx * 7200000,
        type: idx % 3 === 0 ? 'text' : 'url',
        target: idx % 3 === 0 
          ? 'Urgent security update required for your credit account. Verify today.' 
          : `http://secure-paypal-login-net-id-${idx}.com/verify`,
        is_phishing: idx % 2 === 0,
        risk_score: idx % 2 === 0 ? 0.85 : 0.12,
        risk_level: idx % 2 === 0 ? 'HIGH' : 'LOW',
        detection_reasons: idx % 2 === 0 ? ['Missing HTTPS', 'Contains Phishing keywords'] : []
      })));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryLogs();
  }, [limit]);

  // Handle local filter computation
  const filteredRecords = history.filter((record) => {
    const matchesSearch = record.target.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'ALL' || record.type.toUpperCase() === typeFilter;
    
    let matchesVerdict = true;
    if (verdictFilter === 'SAFE') matchesVerdict = !record.is_phishing;
    if (verdictFilter === 'PHISHING') matchesVerdict = record.is_phishing;

    return matchesSearch && matchesType && matchesVerdict;
  });

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    // If invalid (e.g. mock timestamp is milliseconds already)
    if (isNaN(date.getTime()) || date.getFullYear() < 1971) {
      return new Date(timestamp).toLocaleString();
    }
    return date.toLocaleString();
  };

  return (
    <div className="flex flex-col gap-10 relative">
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <History className="text-indigo-400" /> Threat Intelligence Logs
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Historical records of URL scans and text analyses. Check verdicts, risk evaluations, and detection reasons.
        </p>
      </div>

      {/* Filters Card */}
      <GlowCard glowColor="indigo" className="p-5">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3.5 text-slate-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search target URLs/texts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-white/10 bg-slate-950/60 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-4 items-center w-full md:w-auto justify-end">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
              <Filter size={14} /> Type
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="bg-slate-950 border border-white/10 px-3 py-1.5 rounded-lg text-slate-300 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Sources</option>
                <option value="URL">URLs</option>
                <option value="TEXT">Emails/SMS</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
              <Filter size={14} /> Verdict
              <select
                value={verdictFilter}
                onChange={(e) => setVerdictFilter(e.target.value as any)}
                className="bg-slate-950 border border-white/10 px-3 py-1.5 rounded-lg text-slate-300 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Verdicts</option>
                <option value="SAFE">Safe</option>
                <option value="PHISHING">Phishing</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
              Limit
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="bg-slate-950 border border-white/10 px-3 py-1.5 rounded-lg text-slate-300 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      </GlowCard>

      {/* Main Table view */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
          <span className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></span>
          <span className="text-sm text-slate-400 font-bold">Querying Log Databases...</span>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-slate-900/20 border border-white/5 rounded-2xl p-12 text-center text-slate-500 font-semibold text-sm">
          No records matched the active filters.
        </div>
      ) : (
        <GlowCard glowColor="indigo" className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/60 border-b border-white/5 text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">
                  <th className="p-4 pl-6">Inspection Target</th>
                  <th className="p-4">Type</th>
                  <th className="p-4 text-center">Threat Score</th>
                  <th className="p-4">Verdict</th>
                  <th className="p-4">Timestamp</th>
                  <th className="p-4 pr-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {filteredRecords.map((record) => (
                  <tr key={record._id || record.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="p-4 pl-6 max-w-xs sm:max-w-md truncate font-medium text-slate-200" title={record.target}>
                      {record.target}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                        record.type === 'url' 
                          ? 'border-indigo-500/25 bg-indigo-500/10 text-indigo-400' 
                          : 'border-purple-500/25 bg-purple-500/10 text-purple-400'
                      }`}>
                        {record.type}
                      </span>
                    </td>
                    <td className="p-4 text-center font-bold font-mono">
                      {Math.round(record.risk_score * 100)}%
                    </td>
                    <td className="p-4">
                      <StatusBadge status={record.is_phishing ? 'Phishing' : 'Safe'} />
                    </td>
                    <td className="p-4 text-slate-400 text-xs font-mono">
                      {formatDate(record.timestamp)}
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="p-1.5 rounded-lg border border-white/5 bg-white/5 text-slate-400 hover:text-white hover:bg-indigo-500/10 hover:border-indigo-500/20 transition-all"
                        title="Inspect Record Details"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlowCard>
      )}

      {/* Expanded Record Sidebar/Drawer Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-slate-950 border-l border-white/10 h-full p-6 flex flex-col justify-between shadow-2xl animate-slide-in overflow-y-auto">
            <div>
              {/* Header */}
              <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-6">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <FileCode size={20} className="text-indigo-400" /> Record Diagnostics
                </h3>
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body details */}
              <div className="flex flex-col gap-6">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Type & Verdict</h4>
                  <div className="flex gap-3 items-center">
                    <span className="px-2.5 py-0.5 rounded border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 text-xs font-extrabold uppercase">
                      {selectedRecord.type}
                    </span>
                    <StatusBadge status={selectedRecord.is_phishing ? 'PHISHING' : 'SAFE'} />
                    <span className="text-xs font-mono text-slate-500">
                      Score: {Math.round(selectedRecord.risk_score * 100)}%
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Inspected Target</h4>
                  <div className="p-4 rounded-xl border border-white/5 bg-slate-900/30 font-mono text-xs text-slate-200 select-all leading-relaxed whitespace-pre-wrap">
                    {selectedRecord.target}
                  </div>
                </div>

                {selectedRecord.detection_reasons.length > 0 ? (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Triggered Threat Flags</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedRecord.detection_reasons.map((reason, idx) => (
                        <span key={idx} className="bg-red-500/10 border border-red-500/25 text-red-300 text-xs px-3 py-1 rounded-lg font-semibold">
                          ⚠️ {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-950/15 border border-emerald-500/25 text-emerald-400 p-4 rounded-xl flex items-center gap-2.5">
                    <CheckCircle2 size={16} />
                    <span className="text-xs font-semibold">Clean verdict: No threat indicators triggers.</span>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Time Logged</h4>
                  <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
                    <Calendar size={14} />
                    {formatDate(selectedRecord.timestamp)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-white/5 pt-4 flex justify-between items-center text-xs text-slate-600 font-mono">
              <span>DB ObjectId: {selectedRecord._id || selectedRecord.id}</span>
              <button 
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 bg-white/5 border border-white/10 text-slate-300 hover:text-white rounded-lg font-semibold hover:bg-white/10 transition-colors"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
