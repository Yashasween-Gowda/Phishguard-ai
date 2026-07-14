export interface SuspiciousIndicator {
  indicator: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  feature: string;
  value: string;
}

export interface CategoryBreakdownItem {
  label: string;
  icon: string;
  score_contribution: number;
  matched_phrases: string[];
  triggered: boolean;
}

export interface AnalysisMetadata {
  engine_version: string;
  timestamp: number;
  total_categories: number;
  categories_triggered: number;
}

export interface SafeBrowsingResult {
  is_threat: boolean;
  threat_types: string[];
  platforms: string[];
  cached: boolean;
}

export interface VirusTotalResult {
  malicious_count: number;
  total_scanners: number;
  detection_ratio: number;
  community_score: number;
  categories?: Record<string, string>;
  cached: boolean;
  skipped?: boolean;
  reason?: string;
  no_report?: boolean;
}

export interface ExternalIntel {
  google_safe_browsing?: SafeBrowsingResult | null;
  virustotal?: VirusTotalResult | null;
}

export interface ScanResult {
  url?: string;
  text?: string;
  domain?: string;
  prediction: 'phishing' | 'safe';
  is_phishing: boolean;
  threat_score: number;
  phishing_probability?: number;
  confidence: number;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  suspicious_indicators?: SuspiciousIndicator[];
  suspicious_phrases?: string[];
  explainable_reasons?: string[];
  heuristics_flags: string[];
  model_version: string;
  category_breakdown?: Record<string, CategoryBreakdownItem>;
  detected_brands?: string[];
  obfuscation_techniques?: string[];
  analysis_metadata?: AnalysisMetadata;
  external_intel?: ExternalIntel;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function scanUrl(url: string): Promise<ScanResult> {
  const response = await fetch(`${API_BASE_URL}/predict-url`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Failed to scan URL');
  }

  return response.json();
}

export async function scanText(text: string): Promise<ScanResult> {
  const response = await fetch(`${API_BASE_URL}/predict-text`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || errorData.error || 'Failed to scan text');
  }

  return response.json();
}
