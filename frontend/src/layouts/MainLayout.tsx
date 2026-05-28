import React from 'react';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '20px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(3, 7, 18, 0.5)',
        backdropFilter: 'blur(8px)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: '18px',
            color: '#fff',
            boxShadow: '0 0 15px rgba(99, 102, 241, 0.4)'
          }}>P</span>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, letterSpacing: '0.5px' }}>
            PhishGuard <span style={{ color: '#a855f7' }}>AI</span>
          </h1>
        </div>
        <nav style={{ display: 'flex', gap: '24px' }}>
          <a href="#" style={{ color: '#fff', textDecoration: 'none', fontSize: '14px', fontWeight: 500 }}>Dashboard</a>
          <a href="#" style={{ color: '#9ca3af', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 0.2s' }}>Extension</a>
          <a href="#" style={{ color: '#9ca3af', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 0.2s' }}>Models</a>
        </nav>
      </header>

      <main style={{ flex: 1, padding: '40px 20px', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        {children}
      </main>

      <footer style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '24px 40px',
        textAlign: 'center',
        fontSize: '13px',
        color: '#4b5563',
        background: 'rgba(3, 7, 18, 0.8)'
      }}>
        © 2026 PhishGuard AI. All rights reserved. Clean Architecture Threat Prevention.
      </footer>
    </div>
  );
};
