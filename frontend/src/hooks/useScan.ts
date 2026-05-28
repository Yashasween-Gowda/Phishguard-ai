import { useState } from 'react';
import { scanUrl, ScanResult } from '../services/api';

export function useScan() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const performScan = async (url: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await scanUrl(url);
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const clearResult = () => {
    setResult(null);
    setError(null);
  };

  return { loading, error, result, performScan, clearResult };
}
