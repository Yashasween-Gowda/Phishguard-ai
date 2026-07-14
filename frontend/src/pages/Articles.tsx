import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, Search, Clock, User, ArrowLeft, Tag, Star, Filter,
  ChevronRight, Library, Bookmark, Layers, Sparkles
} from 'lucide-react';
import {
  listArticles, getArticle, searchArticles, getArticleStats, getArticleCategories,
  type Article, type ArticleStats
} from '../services/apiAxios';

/* ═══════════════════════════════════════════════════════════════
   Helper: Relative date
   ═══════════════════════════════════════════════════════════════ */
function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

/* ═══════════════════════════════════════════════════════════════
   Category color mapping
   ═══════════════════════════════════════════════════════════════ */
const CAT_COLORS: Record<string, string> = {
  'Phishing': '#ef4444',
  'Vulnerabilities': '#8b5cf6',
  'Malware': '#f97316',
  'Social Engineering': '#eab308',
  'Network Security': '#06b6d4',
  'Threat Intelligence': '#3b82f6',
  'Cloud Security': '#6366f1',
  'Incident Response': '#14b8a6',
  'Authentication': '#22c55e',
  'AI & ML': '#a855f7',
};

/* ═══════════════════════════════════════════════════════════════
   Stats Banner
   ═══════════════════════════════════════════════════════════════ */
function StatsBanner({ stats }: { stats: ArticleStats | null }) {
  const items = [
    { icon: <BookOpen size={16} />, label: 'Articles', value: stats?.total_articles ?? 0, color: '#818cf8' },
    { icon: <Layers size={16} />, label: 'Categories', value: stats?.categories ?? 0, color: '#34d399' },
    { icon: <Star size={16} />, label: 'Featured', value: stats?.featured ?? 0, color: '#fbbf24' },
    { icon: <Clock size={16} />, label: 'Read Time', value: `${stats?.total_read_time ?? 0} min`, color: '#f472b6' },
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 28 }}>
      {items.map((item, i) => (
        <div key={i} className="glass-panel" style={{
          padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12,
          borderRadius: 14, cursor: 'default',
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `${item.color}18`, border: `1px solid ${item.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color,
          }}>{item.icon}</div>
          <div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{item.label}</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#f1f5f9' }}>
              {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Featured Article Card (Hero style)
   ═══════════════════════════════════════════════════════════════ */
function FeaturedCard({ article, onClick }: { article: Article; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative', borderRadius: 20, overflow: 'hidden', cursor: 'pointer',
        background: article.cover_gradient,
        padding: 32, minHeight: 200,
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
        transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        border: '1px solid rgba(255,255,255,0.1)',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 16px 48px rgba(0,0,0,0.4)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'none'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.3)'; }}
    >
      {/* Overlay gradient */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 60%, transparent 100%)',
      }} />
      {/* Featured badge */}
      <div style={{
        position: 'absolute', top: 16, right: 16, zIndex: 2,
        background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.4)',
        borderRadius: 20, padding: '4px 12px', fontSize: 11, fontWeight: 700,
        color: '#fcd34d', display: 'flex', alignItems: 'center', gap: 4,
        backdropFilter: 'blur(8px)',
      }}>
        <Sparkles size={12} /> FEATURED
      </div>
      {/* Icon */}
      <div style={{
        position: 'absolute', top: 20, left: 24, fontSize: 40, zIndex: 2,
        filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))',
      }}>{article.icon}</div>
      {/* Content */}
      <div style={{ position: 'relative', zIndex: 2, marginTop: 48 }}>
        <span style={{
          fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.7)',
          textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, display: 'block',
        }}>{article.category}</span>
        <h3 style={{
          margin: '0 0 8px', fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.3,
        }}>{article.title}</h3>
        <p style={{
          margin: '0 0 12px', fontSize: 13, color: 'rgba(255,255,255,0.75)', lineHeight: 1.5,
          overflow: 'hidden', textOverflow: 'ellipsis',
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        }}>{article.summary}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={12} /> {article.read_time_min} min read
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <User size={12} /> {article.author}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Article Card (Grid style)
   ═══════════════════════════════════════════════════════════════ */
function ArticleCard({ article, onClick, index }: { article: Article; onClick: () => void; index: number }) {
  const catColor = CAT_COLORS[article.category] || '#6b7280';
  return (
    <div
      onClick={onClick}
      className="glass-panel"
      style={{
        padding: 0, borderRadius: 16, cursor: 'pointer', overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        animation: `slideUp 0.4s cubic-bezier(0.16,1,0.3,1) ${index * 0.06}s backwards`,
      }}
    >
      {/* Top gradient strip */}
      <div style={{
        height: 4, background: article.cover_gradient, width: '100%',
      }} />
      <div style={{ padding: '20px 22px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header: icon + category */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ fontSize: 28 }}>{article.icon}</span>
          <span style={{
            background: `${catColor}15`, border: `1px solid ${catColor}30`, color: catColor,
            borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 700,
          }}>{article.category}</span>
        </div>
        {/* Title */}
        <h3 style={{
          margin: '0 0 8px', fontSize: 15, fontWeight: 800, color: '#f1f5f9', lineHeight: 1.4,
          overflow: 'hidden', textOverflow: 'ellipsis',
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        }}>{article.title}</h3>
        {/* Summary */}
        <p style={{
          margin: '0 0 14px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5, flex: 1,
          overflow: 'hidden', textOverflow: 'ellipsis',
          display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
        }}>{article.summary}</p>
        {/* Footer */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.06)',
          fontSize: 12, color: '#64748b',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={12} /> {article.read_time_min} min
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {formatDate(article.created_at)}
            </span>
          </div>
          <span style={{
            color: '#818cf8', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 2,
          }}>
            Read <ChevronRight size={14} />
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Article Detail (Reader) View
   ═══════════════════════════════════════════════════════════════ */
function ArticleReader({ articleId, onBack }: { articleId: string; onBack: () => void }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getArticle(articleId)
      .then(setArticle)
      .catch(() => setArticle(null))
      .finally(() => setLoading(false));
  }, [articleId]);

  if (loading) {
    return (
      <div className="glass-panel" style={{
        height: 400, borderRadius: 16,
        background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 75%)',
        backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
      }} />
    );
  }

  if (!article) {
    return (
      <div className="glass-panel" style={{ padding: 40, textAlign: 'center', borderRadius: 16 }}>
        <p style={{ color: '#ef4444', fontWeight: 700 }}>Article not found.</p>
        <button onClick={onBack} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 10 }}>
          ← Back to Articles
        </button>
      </div>
    );
  }

  const catColor = CAT_COLORS[article.category] || '#6b7280';

  return (
    <div style={{ animation: 'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)' }}>
      {/* Back button */}
      <button onClick={onBack} style={{
        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
        color: '#94a3b8', borderRadius: 10, padding: '8px 16px', fontSize: 13, fontWeight: 600,
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 24,
      }}>
        <ArrowLeft size={15} /> Back to Articles
      </button>

      {/* Hero Banner */}
      <div style={{
        borderRadius: 20, overflow: 'hidden', position: 'relative',
        background: article.cover_gradient, padding: '40px 36px',
        marginBottom: 28,
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(135deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.1) 100%)',
        }} />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <span style={{ fontSize: 48, display: 'block', marginBottom: 16 }}>{article.icon}</span>
          <span style={{
            background: `${catColor}25`, border: `1px solid ${catColor}50`, color: '#fff',
            borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 700,
            display: 'inline-block', marginBottom: 12,
          }}>{article.category}</span>
          <h1 style={{
            margin: '0 0 12px', fontSize: 28, fontWeight: 800, color: '#fff', lineHeight: 1.3,
          }}>{article.title}</h1>
          <p style={{
            margin: '0 0 16px', fontSize: 15, color: 'rgba(255,255,255,0.8)', lineHeight: 1.6,
          }}>{article.summary}</p>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 20, fontSize: 13,
            color: 'rgba(255,255,255,0.65)', flexWrap: 'wrap',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <User size={14} /> {article.author}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={14} /> {article.read_time_min} min read
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Bookmark size={14} /> {formatDate(article.created_at)}
            </span>
          </div>
        </div>
      </div>

      {/* Tags */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {article.tags.map(tag => (
          <span key={tag} style={{
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)',
            color: '#a5b4fc', borderRadius: 20, padding: '4px 12px',
            fontSize: 12, fontWeight: 600,
          }}>
            <Tag size={11} style={{ display: 'inline', marginRight: 4 }} />{tag}
          </span>
        ))}
      </div>

      {/* Article Body - Rendered as styled content */}
      <div className="glass-panel" style={{
        padding: '36px 40px', borderRadius: 18,
        border: '1px solid rgba(99,102,241,0.1)',
      }}>
        <div style={{
          fontSize: 15, color: '#cbd5e1', lineHeight: 1.85,
          whiteSpace: 'pre-wrap',
        }}>
          {(article.body || '').split('\n').map((line, i) => {
            // Render markdown-like headings and lists
            if (line.startsWith('## ')) {
              return <h2 key={i} style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', margin: '28px 0 12px', lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 8 }}>{line.slice(3)}</h2>;
            }
            if (line.startsWith('### ')) {
              return <h3 key={i} style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', margin: '22px 0 10px', lineHeight: 1.3 }}>{line.slice(4)}</h3>;
            }
            if (line.startsWith('- **')) {
              const match = line.match(/^- \*\*(.+?)\*\*:?\s*(.*)/);
              if (match) {
                return (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, paddingLeft: 12 }}>
                    <span style={{ color: '#818cf8', fontWeight: 700, flexShrink: 0 }}>•</span>
                    <span><strong style={{ color: '#e2e8f0' }}>{match[1]}</strong>{match[2] ? `: ${match[2]}` : ''}</span>
                  </div>
                );
              }
            }
            if (line.startsWith('- ')) {
              return (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, paddingLeft: 12 }}>
                  <span style={{ color: '#818cf8', fontWeight: 700, flexShrink: 0 }}>•</span>
                  <span>{line.slice(2)}</span>
                </div>
              );
            }
            if (/^\d+\.\s\*\*/.test(line)) {
              const match = line.match(/^(\d+)\.\s\*\*(.+?)\*\*:?\s*(.*)/);
              if (match) {
                return (
                  <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, paddingLeft: 8 }}>
                    <span style={{
                      width: 24, height: 24, borderRadius: 8, flexShrink: 0,
                      background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 800, color: '#818cf8',
                    }}>{match[1]}</span>
                    <span><strong style={{ color: '#e2e8f0' }}>{match[2]}</strong>{match[3] ? `: ${match[3]}` : ''}</span>
                  </div>
                );
              }
            }
            if (line.startsWith('| ') && line.includes('|')) {
              // Simple table rendering
              if (line.includes('---')) return null; // skip separator rows
              const cells = line.split('|').filter(c => c.trim());
              const isHeader = i > 0 && (article.body || '').split('\n')[i + 1]?.includes('---');
              return (
                <div key={i} style={{
                  display: 'grid', gridTemplateColumns: `repeat(${cells.length}, 1fr)`,
                  gap: 1, background: 'rgba(255,255,255,0.04)', borderRadius: isHeader ? '8px 8px 0 0' : 0,
                  marginBottom: isHeader ? 0 : 1,
                }}>
                  {cells.map((cell, j) => (
                    <div key={j} style={{
                      padding: '8px 12px', fontSize: 13,
                      fontWeight: isHeader ? 700 : 400,
                      color: isHeader ? '#e2e8f0' : '#94a3b8',
                      background: isHeader ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)',
                    }}>{cell.trim().replace(/\*\*/g, '')}</div>
                  ))}
                </div>
              );
            }
            if (line.trim() === '') return <div key={i} style={{ height: 12 }} />;
            // Bold text inline
            const rendered = line.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
            return <p key={i} style={{ margin: '0 0 6px' }} dangerouslySetInnerHTML={{ __html: rendered }} />;
          })}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main Articles Page
   ═══════════════════════════════════════════════════════════════ */
export const Articles: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<ArticleStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const [articlesData, statsData] = await Promise.all([
        listArticles(50, activeCategory || undefined),
        getArticleStats(),
      ]);
      setArticles(articlesData.articles);
      setStats(statsData);
    } catch {
      // handle silently
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await getArticleCategories();
      setCategories(data.categories);
    } catch {
      // fallback
    }
  }, []);

  useEffect(() => { fetchArticles(); fetchCategories(); }, [fetchArticles, fetchCategories]);

  // Handle search
  useEffect(() => {
    if (!searchQuery.trim()) {
      fetchArticles();
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await searchArticles(searchQuery.trim());
        setArticles(data.articles);
      } catch {
        // silently handle
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchArticles]);

  const featured = articles.filter(a => a.featured);
  const regular = articles.filter(a => !a.featured);

  if (selectedArticle) {
    return (
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        {/* Page Header */}
        <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
            border: '1px solid rgba(99,102,241,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={22} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#f1f5f9' }}>Knowledge Base</h1>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>Cybersecurity educational resources</p>
          </div>
        </div>
        <ArticleReader articleId={selectedArticle} onBack={() => setSelectedArticle(null)} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.2))',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Library size={22} style={{ color: '#818cf8' }} />
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: 10 }}>
            Knowledge Base
            <span style={{
              fontSize: 11, fontWeight: 700, background: 'rgba(34,197,94,0.15)',
              border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80',
              padding: '3px 10px', borderRadius: 20,
            }}>LEARN</span>
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Curated cybersecurity articles to sharpen your threat awareness and defense skills
          </p>
        </div>
      </div>

      {/* Stats */}
      <StatsBanner stats={stats} />

      {/* Search & Category Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 280px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search articles by topic, keyword, or tag..."
            style={{ width: '100%', boxSizing: 'border-box', paddingLeft: 40, fontSize: 14 }}
          />
        </div>
      </div>

      {/* Category filter pills */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28,
        paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <button
          onClick={() => setActiveCategory(null)}
          style={{
            background: !activeCategory ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${!activeCategory ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.08)'}`,
            color: !activeCategory ? '#818cf8' : '#9ca3af', borderRadius: 20,
            padding: '5px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}
        ><Filter size={11} style={{ marginRight: 4, display: 'inline' }} />All</button>
        {categories.map(cat => {
          const sel = activeCategory === cat;
          const clr = CAT_COLORS[cat] || '#6b7280';
          return (
            <button key={cat} onClick={() => setActiveCategory(sel ? null : cat)} style={{
              background: sel ? `${clr}22` : 'rgba(255,255,255,0.03)',
              border: `1px solid ${sel ? `${clr}50` : 'rgba(255,255,255,0.08)'}`,
              color: sel ? clr : '#9ca3af', borderRadius: 20,
              padding: '5px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}>{cat}</button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="glass-panel" style={{
              height: 260, borderRadius: 16,
              background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 75%)',
              backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite',
            }} />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="glass-panel" style={{ padding: 60, textAlign: 'center', borderRadius: 16 }}>
          <BookOpen size={48} style={{ color: '#334155', marginBottom: 16 }} />
          <p style={{ fontSize: 16, fontWeight: 700, color: '#64748b', margin: 0 }}>
            No articles found matching your search.
          </p>
        </div>
      ) : (
        <>
          {/* Featured Articles - Hero Row */}
          {featured.length > 0 && !searchQuery && !activeCategory && (
            <div style={{ marginBottom: 32 }}>
              <h2 style={{
                fontSize: 15, fontWeight: 800, color: '#f1f5f9', margin: '0 0 16px',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <Sparkles size={16} style={{ color: '#fbbf24' }} /> Featured Articles
              </h2>
              <div style={{
                display: 'grid',
                gridTemplateColumns: featured.length >= 2 ? 'repeat(auto-fit, minmax(340px, 1fr))' : '1fr',
                gap: 16,
              }}>
                {featured.map(article => (
                  <FeaturedCard
                    key={article.id}
                    article={article}
                    onClick={() => setSelectedArticle(article.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Regular Articles Grid */}
          {(searchQuery || activeCategory ? articles : regular).length > 0 && (
            <div>
              <h2 style={{
                fontSize: 15, fontWeight: 800, color: '#f1f5f9', margin: '0 0 16px',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <BookOpen size={16} style={{ color: '#818cf8' }} />
                {searchQuery ? `Search Results (${articles.length})` : activeCategory ? activeCategory : 'All Articles'}
              </h2>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 16,
              }}>
                {(searchQuery || activeCategory ? articles : regular).map((article, idx) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    index={idx}
                    onClick={() => setSelectedArticle(article.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
