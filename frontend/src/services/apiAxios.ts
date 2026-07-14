import axios from 'axios';
import type { ScanResult } from './api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, // 15 seconds timeout
});

export async function scanUrl(url: string): Promise<ScanResult> {
  const response = await apiClient.post<ScanResult>('/predict-url', { url });
  return response.data;
}

export async function scanText(text: string): Promise<ScanResult> {
  const response = await apiClient.post<ScanResult>('/predict-text', { text });
  return response.data;
}

export interface StatsResponse {
  total_url_predictions: number;
  total_text_predictions: number;
  phishing_urls_detected: number;
  phishing_texts_detected: number;
  safe_urls_detected: number;
  safe_texts_detected: number;
  uptime_seconds: number;
  storage_engine: string;
}

export async function getStats(): Promise<StatsResponse> {
  const response = await apiClient.get<StatsResponse>('/stats');
  return response.data;
}

export interface HistoryRecord {
  _id?: string;
  id?: string;
  type: 'url' | 'text';
  target: string;
  is_phishing: boolean;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  detection_reasons: string[];
  timestamp: number;
}

export interface HistoryResponse {
  limit: number;
  count: number;
  history: HistoryRecord[];
}

export async function getHistory(limit = 50): Promise<HistoryResponse> {
  const response = await apiClient.get<HistoryResponse>('/history', {
    params: { limit },
  });
  return response.data;
}

// ── Discussion Forum API ────────────────────────────────────

export interface DiscussionThread {
  id: string;
  _id?: string;
  author: string;
  title: string;
  body: string;
  tags: string[];
  upvotes: number;
  upvoted_by: string[];
  reply_count: number;
  created_at: number;
  updated_at: number;
}

export interface DiscussionReply {
  id: string;
  _id?: string;
  thread_id: string;
  author: string;
  body: string;
  upvotes: number;
  created_at: number;
}

export interface ThreadsResponse {
  count: number;
  threads: DiscussionThread[];
}

export interface ThreadDetailResponse {
  thread: DiscussionThread;
  replies: DiscussionReply[];
}

export interface DiscussionStats {
  total_threads: number;
  total_replies: number;
}

export async function createThread(
  author: string, title: string, body: string, tags: string[]
): Promise<DiscussionThread> {
  const response = await apiClient.post<DiscussionThread>('/discussions', {
    author, title, body, tags,
  });
  return response.data;
}

export async function listThreads(
  limit = 50, tag?: string
): Promise<ThreadsResponse> {
  const response = await apiClient.get<ThreadsResponse>('/discussions', {
    params: { limit, ...(tag ? { tag } : {}) },
  });
  return response.data;
}

export async function getThreadDetail(
  threadId: string
): Promise<ThreadDetailResponse> {
  const response = await apiClient.get<ThreadDetailResponse>(`/discussions/${threadId}`);
  return response.data;
}

export async function replyToThread(
  threadId: string, author: string, body: string
): Promise<DiscussionReply> {
  const response = await apiClient.post<DiscussionReply>(`/discussions/${threadId}/reply`, {
    author, body,
  });
  return response.data;
}

export async function upvoteThread(
  threadId: string, user: string
): Promise<{ upvotes: number }> {
  const response = await apiClient.post<{ upvotes: number }>(`/discussions/${threadId}/upvote`, {
    user,
  });
  return response.data;
}

export async function getDiscussionStats(): Promise<DiscussionStats> {
  const response = await apiClient.get<DiscussionStats>('/discussions/stats');
  return response.data;
}

// ── Articles / Knowledge Base API ───────────────────────────

export interface Article {
  id: string;
  title: string;
  summary: string;
  body?: string;
  author: string;
  category: string;
  tags: string[];
  read_time_min: number;
  featured: boolean;
  cover_gradient: string;
  icon: string;
  created_at: number;
}

export interface ArticlesResponse {
  count: number;
  articles: Article[];
}

export interface ArticleSearchResponse {
  count: number;
  query: string;
  articles: Article[];
}

export interface ArticleStats {
  total_articles: number;
  categories: number;
  featured: number;
  total_read_time: number;
}

export async function listArticles(
  limit = 50, category?: string, featured?: boolean
): Promise<ArticlesResponse> {
  const params: Record<string, string | number> = { limit };
  if (category) params.category = category;
  if (featured) params.featured = 'true';
  const response = await apiClient.get<ArticlesResponse>('/articles', { params });
  return response.data;
}

export async function getArticle(articleId: string): Promise<Article> {
  const response = await apiClient.get<Article>(`/articles/${articleId}`);
  return response.data;
}

export async function searchArticles(query: string): Promise<ArticleSearchResponse> {
  const response = await apiClient.get<ArticleSearchResponse>('/articles/search', {
    params: { q: query },
  });
  return response.data;
}

export async function getArticleCategories(): Promise<{ categories: string[] }> {
  const response = await apiClient.get<{ categories: string[] }>('/articles/categories');
  return response.data;
}

export async function getArticleStats(): Promise<ArticleStats> {
  const response = await apiClient.get<ArticleStats>('/articles/stats');
  return response.data;
}
