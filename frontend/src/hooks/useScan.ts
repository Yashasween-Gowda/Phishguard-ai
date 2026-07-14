import { useState } from 'react';
import { scanUrl, scanText } from '../services/api';
import type { ScanResult } from '../services/api';

export function useScan() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [mode, setMode] = useState<'url' | 'text'>('url');

  const performUrlScan = async (url: string) => {
    setLoading(true);
    setError(null);
    setMode('url');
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

  const performTextScan = async (text: string) => {
    setLoading(true);
    setError(null);
    setMode('text');
    try {
      const data = await scanText(text);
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

  return { loading, error, result, mode, setMode, performUrlScan, performTextScan, clearResult };
}
