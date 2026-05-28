import React from 'react';
import { ScanForm } from '../components/ScanForm';
import { useScan } from '../hooks/useScan';

export const Dashboard: React.FC = () => {
  const { loading, error, result, performScan, clearResult } = useScan();

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'HIGH': return '#ef4444';
      case 'MEDIUM': return '#f59e0b';
      default: return '#10b981';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <div style={{ textAlign: 'center', position: 'relative', padding: '20px 0' }}>
        <div className="glow-bg" style={{ top: '-100px', left: 'calc(50% - 150px)' }}></div>
        <h2 style={{ fontSize: '36px', fontWeight: 800, margin: '0 0 12px 0', background: 'linear-gradient(135deg, #fff 0%, #a5b4fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Real-Time Phishing Intelligence
        </h2>
        <p style={{ color: '#9ca3af', fontSize: '18px', maxWidth: '600px', margin: '0 auto' }}>
          Instantly inspect URLs using advanced heuristic analysis and machine learning threat models to defend against malicious phishing scams.
        </p>
      </div>

      <div className="glass-panel" style={{ padding: '32px', maxWidth: '800px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        <ScanForm onScan={performScan} loading={loading} />

        {error && (
          <div style={{ marginTop: '24px', padding: '16px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#fca5a5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{error}</span>
            <button onClick={clearResult} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: 0, fontSize: '14px', textDecoration: 'underline' }}>Dismiss</button>
          </div>
        )}

        {result && (
          <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.4s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>Scan Results</h3>
                <span style={{ fontSize: '14px', color: '#9ca3af' }}>Domain: {result.domain}</span>
              </div>
              <button onClick={clearResult} style={{ background: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', padding: '6px 12px', fontSize: '13px' }}>Clear</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)' }}>
                <span style={{ fontSize: '13px', color: '#9ca3af' }}>Risk Level</span>
                <strong style={{ fontSize: '28px', color: getRiskColor(result.risk_level), letterSpacing: '1px' }}>
                  {result.risk_level}
                </strong>
              </div>

              <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)' }}>
                <span style={{ fontSize: '13px', color: '#9ca3af' }}>Risk Score</span>
                <strong style={{ fontSize: '28px', color: getRiskColor(result.risk_level) }}>
                  {Math.round(result.risk_score * 100)}%
                </strong>
              </div>

              <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.02)' }}>
                <span style={{ fontSize: '13px', color: '#9ca3af' }}>Verdict</span>
                <strong style={{ fontSize: '24px', color: result.is_phishing ? '#ef4444' : '#10b981' }}>
                  {result.is_phishing ? 'DANGEROUS' : 'SAFE'}
                </strong>
              </div>
            </div>

            {result.heuristics_flags.length > 0 ? (
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', color: '#cbd5e1' }}>Detected Signals</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {result.heuristics_flags.map((flag, idx) => (
                    <span key={idx} style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 }}>
                      {flag.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.1)', color: '#a7f3d0', fontSize: '14px', textAlign: 'center' }}>
                No immediate threat signatures or anomalies detected.
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};
