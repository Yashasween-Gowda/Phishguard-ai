export interface ScanResult {
  url: string;
  domain: string;
  is_phishing: boolean;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  heuristics_flags: string[];
  model_version: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function scanUrl(url: string): Promise<ScanResult> {
  const response = await fetch(`${API_BASE_URL}/detection/scan-url`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to scan URL');
  }

  return response.json();
}
