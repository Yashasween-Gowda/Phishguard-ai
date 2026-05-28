import React, { useState } from 'react';

interface ScanFormProps {
  onScan: (url: string) => void;
  loading: boolean;
}

export const ScanForm: React.FC<ScanFormProps> = ({ onScan, loading }) => {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onScan(url.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ position: 'relative', display: 'flex', gap: '12px' }}>
          <input
            type="text"
            placeholder="Enter URL to inspect (e.g. paypaI-security-verify.com)..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            style={{
              padding: '0 28px',
              fontSize: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: loading || !url.trim() ? 0.6 : 1,
              pointerEvents: loading || !url.trim() ? 'none' : 'auto'
            }}
          >
            {loading ? (
              <span className="spinner" style={{
                width: '18px',
                height: '18px',
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#fff',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }}></span>
            ) : 'Analyze'}
          </button>
        </div>
      </div>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </form>
  );
};
