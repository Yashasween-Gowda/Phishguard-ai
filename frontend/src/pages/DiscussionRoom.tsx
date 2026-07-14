import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MessageSquare, Plus, ArrowLeft, Send, ThumbsUp, Tag, Clock, User, Search,
  Hash, Filter, X, ChevronUp, MessageCircle, Shield, Zap, Users
} from 'lucide-react';
import {
  listThreads, createThread, getThreadDetail, replyToThread, upvoteThread,
  getDiscussionStats,
  type DiscussionThread, type DiscussionReply, type DiscussionStats
} from '../services/apiAxios';

/* ═══════════════════════════════════════════════════════════════
   Helper: Relative time formatter
   ═══════════════════════════════════════════════════════════════ */
function timeAgo(ts: number): string {
  const diff = Math.floor(Date.now() / 1000 - ts);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(ts * 1000).toLocaleDateString();
}

/* ═══════════════════════════════════════════════════════════════
   Preset tags for cybersecurity topics
   ═══════════════════════════════════════════════════════════════ */
const TAG_OPTIONS = [
  'Phishing', 'Malware', 'Ransomware', 'Social Engineering', 'Zero-Day',
  'Incident Response', 'Threat Intel', 'OSINT', 'Network Security', 'Cloud Security',
  'Red Team', 'Blue Team', 'Bug Bounty', 'CTF', 'General'
];

const TAG_COLORS: Record<string, string> = {
  'Phishing': '#ef4444',
  'Malware': '#f97316',
  'Ransomware': '#dc2626',
  'Social Engineering': '#eab308',
  'Zero-Day': '#ec4899',
  'Incident Response': '#06b6d4',
  'Threat Intel': '#8b5cf6',
  'OSINT': '#3b82f6',
  'Network Security': '#14b8a6',
  'Cloud Security': '#6366f1',
  'Red Team': '#f43f5e',
  'Blue Team': '#0ea5e9',
  'Bug Bounty': '#22c55e',
  'CTF': '#a855f7',
  'General': '#6b7280',
};

/* ═══════════════════════════════════════════════════════════════
   Avatar Component (deterministic color from name)
   ═══════════════════════════════════════════════════════════════ */
function UserAvatar({ name, size = 36 }: { name: string; size?: number }) {
  const hash = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const hue = hash % 360;
  const initial = name.charAt(0).toUpperCase();
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        background: `linear-gradient(135deg, hsl(${hue},70%,45%), hsl(${(hue + 40) % 360},60%,55%))`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.42, fontWeight: 800, color: '#fff',
        flexShrink: 0, boxShadow: `0 0 12px hsla(${hue},70%,50%,0.25)`,
      }}
    >
      {initial}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Stats Banner
   ═══════════════════════════════════════════════════════════════ */
function StatsBanner({ stats }: { stats: DiscussionStats | null }) {
  const items = [
    { icon: <MessageSquare size={16} />, label: 'Threads', value: stats?.total_threads ?? 0, color: '#818cf8' },
    { icon: <MessageCircle size={16} />, label: 'Replies', value: stats?.total_replies ?? 0, color: '#34d399' },
    { icon: <Users size={16} />, label: 'Community', value: 'Active', color: '#fbbf24' },
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
      {items.map((item, i) => (
        <div key={i} className="glass-panel" style={{
          padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14,
          borderRadius: 14, cursor: 'default',
        }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: `${item.color}18`, border: `1px solid ${item.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color,
          }}>{item.icon}</div>
          <div>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{item.label}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9' }}>
              {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Create Thread Modal
   ═══════════════════════════════════════════════════════════════ */
interface CreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function CreateThreadModal({ open, onClose, onCreated }: CreateModalProps) {
  const [author, setAuthor] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (!author.trim() || !title.trim() || !body.trim()) {
      setError('All fields are required.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await createThread(author.trim(), title.trim(), body.trim(), selectedTags);
      setAuthor(''); setTitle(''); setBody(''); setSelectedTags([]);
      onCreated();
      onClose();
    } catch {
      setError('Failed to create thread. Check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 620,
          background: 'linear-gradient(145deg, #111827 0%, #0f172a 100%)',
          border: '1px solid rgba(99,102,241,0.2)',
          borderRadius: 20, padding: 32,
          boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(99,102,241,0.1)',
          animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <Plus size={20} style={{ color: '#818cf8' }} />
            Start a Discussion
          </h2>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 10, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#94a3b8', padding: 0,
          }}><X size={16} /></button>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#fca5a5',
          }}>{error}</div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              <User size={12} style={{ display: 'inline', marginRight: 6 }} />Display Name
            </label>
            <input
              value={author} onChange={e => setAuthor(e.target.value)}
              placeholder="CyberAnalyst_42"
              style={{ width: '100%', boxSizing: 'border-box', fontSize: 14 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              <Hash size={12} style={{ display: 'inline', marginRight: 6 }} />Thread Title
            </label>
            <input
              value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g., New phishing campaign targeting Office 365 users"
              style={{ width: '100%', boxSizing: 'border-box', fontSize: 14 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              <MessageSquare size={12} style={{ display: 'inline', marginRight: 6 }} />Content
            </label>
            <textarea
              value={body} onChange={e => setBody(e.target.value)}
              placeholder="Share your analysis, observations, or questions with the community..."
              rows={5}
              style={{
                width: '100%', boxSizing: 'border-box', fontSize: 14,
                background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff', borderRadius: 12, padding: '14px 20px', resize: 'vertical',
                outline: 'none', fontFamily: 'inherit', lineHeight: 1.6,
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 8, display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              <Tag size={12} style={{ display: 'inline', marginRight: 6 }} />Tags
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TAG_OPTIONS.map(tag => {
                const sel = selectedTags.includes(tag);
                const clr = TAG_COLORS[tag] || '#6b7280';
                return (
                  <button key={tag} onClick={() => toggleTag(tag)} style={{
                    background: sel ? `${clr}22` : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${sel ? `${clr}50` : 'rgba(255,255,255,0.08)'}`,
                    color: sel ? clr : '#9ca3af', borderRadius: 20,
                    padding: '5px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.15s', transform: sel ? 'scale(1.05)' : 'none',
                  }}>{tag}</button>
                );
              })}
            </div>
          </div>

          <button onClick={handleSubmit} disabled={loading} style={{
            background: loading ? '#374151' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            color: '#fff', padding: '14px 28px', borderRadius: 14, fontSize: 15, fontWeight: 700,
            border: 'none', cursor: loading ? 'default' : 'pointer', marginTop: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.35)',
          }}>
            {loading ? (
              <><div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} /> Creating...</>
            ) : (
              <><Zap size={16} /> Post Discussion</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Thread List View
   ═══════════════════════════════════════════════════════════════ */
interface ThreadListProps {
  threads: DiscussionThread[];
  loading: boolean;
  onSelect: (id: string) => void;
  onUpvote: (id: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeTag: string | null;
  onTagFilter: (tag: string | null) => void;
  onNewThread: () => void;
}

function ThreadList({
  threads, loading, onSelect, onUpvote, searchQuery, onSearchChange, activeTag, onTagFilter, onNewThread
}: ThreadListProps) {
  const filtered = threads.filter(t => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q) || t.author.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{
          flex: '1 1 280px', position: 'relative',
        }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            value={searchQuery} onChange={e => onSearchChange(e.target.value)}
            placeholder="Search discussions..."
            style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 40, fontSize: 14 }}
          />
        </div>
        <button onClick={onNewThread} style={{
          background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: '#fff',
          padding: '12px 22px', borderRadius: 12, fontSize: 14, fontWeight: 700, border: 'none',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
          boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
        }}>
          <Plus size={16} /> New Thread
        </button>
      </div>

      {/* Tag Filters */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24,
        paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <button
          onClick={() => onTagFilter(null)}
          style={{
            background: !activeTag ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${!activeTag ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.08)'}`,
            color: !activeTag ? '#818cf8' : '#9ca3af', borderRadius: 20,
            padding: '5px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}
        ><Filter size={11} style={{ marginRight: 4, display: 'inline' }} />All</button>
        {TAG_OPTIONS.slice(0, 10).map(tag => {
          const sel = activeTag === tag;
          const clr = TAG_COLORS[tag] || '#6b7280';
          return (
            <button key={tag} onClick={() => onTagFilter(sel ? null : tag)} style={{
              background: sel ? `${clr}22` : 'rgba(255,255,255,0.03)',
              border: `1px solid ${sel ? `${clr}50` : 'rgba(255,255,255,0.08)'}`,
              color: sel ? clr : '#9ca3af', borderRadius: 20,
              padding: '5px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}>{tag}</button>
          );
        })}
      </div>

      {/* Thread Cards */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1,2,3].map(i => (
            <div key={i} className="glass-panel" style={{
              padding: 24, borderRadius: 16,
              background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 75%)',
              backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
              height: 120,
            }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel" style={{
          padding: 60, textAlign: 'center', borderRadius: 16,
        }}>
          <MessageSquare size={48} style={{ color: '#334155', marginBottom: 16 }} />
          <p style={{ fontSize: 16, fontWeight: 700, color: '#64748b', margin: 0 }}>
            {searchQuery || activeTag ? 'No discussions match your filter.' : 'No discussions yet.'}
          </p>
          <p style={{ fontSize: 13, color: '#475569', marginTop: 8 }}>
            Be the first to start a cybersecurity discussion!
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((thread, idx) => (
            <div
              key={thread.id}
              className="glass-panel"
              style={{
                padding: 24, borderRadius: 16, cursor: 'pointer',
                animation: `slideUp 0.4s cubic-bezier(0.16,1,0.3,1) ${idx * 0.06}s backwards`,
                display: 'flex', gap: 16,
              }}
              onClick={() => onSelect(thread.id)}
            >
              {/* Upvote Column */}
              <div
                onClick={e => { e.stopPropagation(); onUpvote(thread.id); }}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  minWidth: 48, paddingTop: 4,
                }}
              >
                <button style={{
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer', color: '#818cf8',
                  padding: 0, transition: 'all 0.15s',
                }}>
                  <ChevronUp size={20} />
                </button>
                <span style={{ fontSize: 14, fontWeight: 800, color: '#e2e8f0' }}>
                  {thread.upvotes}
                </span>
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{
                  margin: '0 0 8px', fontSize: 16, fontWeight: 800, color: '#f1f5f9',
                  lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>{thread.title}</h3>
                <p style={{
                  margin: '0 0 12px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5,
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>{thread.body}</p>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  {/* Tags */}
                  {thread.tags.map(tag => {
                    const clr = TAG_COLORS[tag] || '#6b7280';
                    return (
                      <span key={tag} style={{
                        background: `${clr}15`, border: `1px solid ${clr}30`,
                        color: clr, borderRadius: 20, padding: '3px 10px',
                        fontSize: 11, fontWeight: 700,
                      }}>{tag}</span>
                    );
                  })}
                  <div style={{ flex: 1 }} />
                  {/* Meta */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#64748b' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MessageCircle size={13} /> {thread.reply_count}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <UserAvatar name={thread.author} size={18} />
                      <span style={{ fontWeight: 600, color: '#94a3b8' }}>{thread.author}</span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} /> {timeAgo(thread.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Thread Detail View
   ═══════════════════════════════════════════════════════════════ */
interface ThreadDetailViewProps {
  threadId: string;
  onBack: () => void;
}

function ThreadDetailView({ threadId, onBack }: ThreadDetailViewProps) {
  const [thread, setThread] = useState<DiscussionThread | null>(null);
  const [replies, setReplies] = useState<DiscussionReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const repliesEndRef = useRef<HTMLDivElement>(null);

  const fetchDetail = useCallback(async () => {
    try {
      const data = await getThreadDetail(threadId);
      setThread(data.thread);
      setReplies(data.replies);
    } catch {
      // handle error silently
    } finally {
      setLoading(false);
    }
  }, [threadId]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const handleReply = async () => {
    if (!replyAuthor.trim() || !replyBody.trim()) return;
    setSubmitting(true);
    try {
      await replyToThread(threadId, replyAuthor.trim(), replyBody.trim());
      setReplyBody('');
      await fetchDetail();
      repliesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      // error
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async () => {
    if (!thread) return;
    try {
      const result = await upvoteThread(threadId, 'viewer');
      setThread(prev => prev ? { ...prev, upvotes: result.upvotes } : prev);
    } catch { /* */ }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="glass-panel" style={{
          height: 200, borderRadius: 16,
          background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 75%)',
          backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
        }} />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="glass-panel" style={{ padding: 40, textAlign: 'center', borderRadius: 16 }}>
        <p style={{ color: '#ef4444', fontWeight: 700 }}>Thread not found.</p>
        <button onClick={onBack} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 10 }}>
          ← Back to Discussions
        </button>
      </div>
    );
  }

  return (
    <div style={{ animation: 'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)' }}>
      {/* Back button */}
      <button onClick={onBack} style={{
        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
        color: '#94a3b8', borderRadius: 10, padding: '8px 16px', fontSize: 13, fontWeight: 600,
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20,
      }}>
        <ArrowLeft size={15} /> Back to Discussions
      </button>

      {/* Thread Body */}
      <div className="glass-panel" style={{ padding: 32, borderRadius: 18, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 20 }}>
          {/* Upvote */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <button onClick={handleUpvote} style={{
              background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)',
              borderRadius: 12, width: 48, height: 48, display: 'flex', alignItems: 'center',
              justifyContent: 'center', cursor: 'pointer', color: '#818cf8', padding: 0,
            }}>
              <ThumbsUp size={20} />
            </button>
            <span style={{ fontSize: 18, fontWeight: 800, color: '#e2e8f0' }}>{thread.upvotes}</span>
          </div>
          {/* Content */}
          <div style={{ flex: 1 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 22, fontWeight: 800, color: '#f1f5f9', lineHeight: 1.3 }}>
              {thread.title}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserAvatar name={thread.author} size={24} />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#c7d2fe' }}>{thread.author}</span>
              </div>
              <span style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={12} /> {new Date(thread.created_at * 1000).toLocaleString()}
              </span>
              {thread.tags.map(tag => {
                const clr = TAG_COLORS[tag] || '#6b7280';
                return (
                  <span key={tag} style={{
                    background: `${clr}15`, border: `1px solid ${clr}30`, color: clr,
                    borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 700,
                  }}>{tag}</span>
                );
              })}
            </div>
            <p style={{ margin: 0, fontSize: 15, color: '#cbd5e1', lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>
              {thread.body}
            </p>
          </div>
        </div>
      </div>

      {/* Replies Section */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{
          fontSize: 15, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8,
          margin: '0 0 16px',
        }}>
          <MessageCircle size={16} style={{ color: '#34d399' }} />
          {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
        </h3>

        {replies.length === 0 ? (
          <div className="glass-panel" style={{ padding: 32, textAlign: 'center', borderRadius: 14 }}>
            <p style={{ color: '#64748b', margin: 0, fontSize: 14 }}>No replies yet. Be the first to contribute!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {replies.map((reply, idx) => (
              <div
                key={reply.id}
                style={{
                  background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 14, padding: 20,
                  animation: `slideUp 0.35s cubic-bezier(0.16,1,0.3,1) ${idx * 0.05}s backwards`,
                  marginLeft: 20, borderLeft: '3px solid rgba(99,102,241,0.25)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <UserAvatar name={reply.author} size={28} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#c7d2fe' }}>{reply.author}</span>
                  <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={11} /> {timeAgo(reply.created_at)}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                  {reply.body}
                </p>
              </div>
            ))}
          </div>
        )}
        <div ref={repliesEndRef} />
      </div>

      {/* Reply Form */}
      <div className="glass-panel" style={{
        padding: 24, borderRadius: 16,
        border: '1px solid rgba(99,102,241,0.15)',
      }}>
        <h4 style={{ margin: '0 0 16px', fontSize: 14, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Send size={14} style={{ color: '#818cf8' }} /> Post a Reply
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            value={replyAuthor} onChange={e => setReplyAuthor(e.target.value)}
            placeholder="Your display name"
            style={{ fontSize: 14, width: '100%', boxSizing: 'border-box' }}
          />
          <textarea
            value={replyBody} onChange={e => setReplyBody(e.target.value)}
            placeholder="Share your insight, analysis, or response..."
            rows={4}
            style={{
              width: '100%', boxSizing: 'border-box', fontSize: 14,
              background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)',
              color: '#fff', borderRadius: 12, padding: '14px 20px', resize: 'vertical',
              outline: 'none', fontFamily: 'inherit', lineHeight: 1.6,
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={handleReply} disabled={submitting} style={{
              background: submitting ? '#374151' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              color: '#fff', padding: '12px 24px', borderRadius: 12, fontSize: 14, fontWeight: 700,
              border: 'none', cursor: submitting ? 'default' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: submitting ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
            }}>
              {submitting ? (
                <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} /> Sending...</>
              ) : (
                <><Send size={14} /> Submit Reply</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main Discussion Room Page
   ═══════════════════════════════════════════════════════════════ */
export const DiscussionRoom: React.FC = () => {
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [stats, setStats] = useState<DiscussionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const fetchThreads = useCallback(async () => {
    setLoading(true);
    try {
      const [threadData, statsData] = await Promise.all([
        listThreads(50, activeTag || undefined),
        getDiscussionStats(),
      ]);
      setThreads(threadData.threads);
      setStats(statsData);
    } catch {
      // silently handle — backend may be offline
    } finally {
      setLoading(false);
    }
  }, [activeTag]);

  useEffect(() => { fetchThreads(); }, [fetchThreads]);

  const handleUpvote = async (threadId: string) => {
    try {
      const result = await upvoteThread(threadId, 'viewer');
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, upvotes: result.upvotes } : t));
    } catch { /* */ }
  };

  if (selectedThread) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {/* Page Header */}
        <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
            border: '1px solid rgba(99,102,241,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <MessageSquare size={22} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#f1f5f9' }}>
              Discussion Room
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
              Cybersecurity community knowledge exchange
            </p>
          </div>
        </div>
        <ThreadDetailView threadId={selectedThread} onBack={() => { setSelectedThread(null); fetchThreads(); }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Shield size={22} style={{ color: '#818cf8' }} />
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
            Discussion Room
            <span style={{
              fontSize: 11, fontWeight: 700, background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8',
              padding: '3px 10px', borderRadius: 20,
            }}>COMMUNITY</span>
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Share threat intelligence, discuss attack patterns, and collaborate with the security community
          </p>
        </div>
      </div>

      {/* Stats Banner */}
      <StatsBanner stats={stats} />

      {/* Thread List */}
      <ThreadList
        threads={threads}
        loading={loading}
        onSelect={setSelectedThread}
        onUpvote={handleUpvote}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeTag={activeTag}
        onTagFilter={setActiveTag}
        onNewThread={() => setShowCreateModal(true)}
      />

      {/* Create Modal */}
      <CreateThreadModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={fetchThreads}
      />
    </div>
  );
};
