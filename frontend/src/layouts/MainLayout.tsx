import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Shield, LayoutDashboard, Globe, Mail, History, Info, Activity, MessageSquare, BookOpen } from 'lucide-react';
import { getStats } from '../services/apiAxios';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        await getStats();
        setApiOnline(true);
      } catch {
        setApiOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check status every 30s
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { to: '/', label: 'Home', icon: <Shield size={16} /> },
    { to: '/scan-url', label: 'URL Scanner', icon: <Globe size={16} /> },
    { to: '/analyze-email', label: 'Email Analyzer', icon: <Mail size={16} /> },
    { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { to: '/history', label: 'Threat History', icon: <History size={16} /> },
    { to: '/discussions', label: 'Discussions', icon: <MessageSquare size={16} /> },
    { to: '/articles', label: 'Articles', icon: <BookOpen size={16} /> },
    { to: '/about', label: 'About', icon: <Info size={16} /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#030712] text-slate-100 font-sans antialiased relative">
      {/* Background cyber grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(120,119,198,0.08),rgba(0,0,0,0))] pointer-events-none z-0" />
      
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-slate-950/70 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-90">
            <span className="bg-gradient-to-br from-indigo-500 to-purple-600 w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              P
            </span>
            <h1 className="text-lg font-black tracking-tight text-white">
              PhishGuard <span className="text-purple-500">AI</span>
            </h1>
          </Link>
          
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                  }`
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
          
          <div className="flex items-center gap-3">
            {/* API Status indicator */}
            <div className="flex items-center gap-2 bg-slate-900/50 border border-white/5 px-3 py-1.5 rounded-lg text-xs font-semibold">
              <Activity size={12} className={apiOnline ? 'text-emerald-400 animate-pulse' : 'text-slate-400'} />
              <span>API:</span>
              {apiOnline === null ? (
                <span className="text-slate-500">Checking...</span>
              ) : apiOnline ? (
                <span className="text-emerald-400 font-bold">ONLINE</span>
              ) : (
                <span className="text-red-400 font-bold">OFFLINE</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile nav toolbar */}
      <div className="md:hidden sticky top-16 z-40 w-full border-b border-white/5 bg-slate-950/90 py-2 overflow-x-auto scrollbar-none flex gap-1.5 px-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </div>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full z-10 box-border">
        {children}
      </main>

      <footer className="w-full border-t border-white/5 py-6 text-center text-xs text-slate-500 bg-slate-950/80 z-10">
        <p className="font-semibold">© 2026 PhishGuard AI. Advanced Deep Learning & NLP Phishing Prevention.</p>
        <p className="text-slate-600 mt-1 font-mono">Build v2.1.0-RC | Clean Architecture Design</p>
      </footer>
    </div>
  );
};
