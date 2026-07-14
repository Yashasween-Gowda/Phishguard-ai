import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { Home } from './pages/Home';
import { UrlScanner } from './pages/UrlScanner';
import { EmailAnalyzer } from './pages/EmailAnalyzer';
import { Dashboard } from './pages/Dashboard';
import { ThreatHistory } from './pages/ThreatHistory';
import { DiscussionRoom } from './pages/DiscussionRoom';
import { Articles } from './pages/Articles';
import { About } from './pages/About';

const App: React.FC = () => {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/scan-url" element={<UrlScanner />} />
        <Route path="/analyze-email" element={<EmailAnalyzer />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<ThreatHistory />} />
        <Route path="/discussions" element={<DiscussionRoom />} />
        <Route path="/articles" element={<Articles />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </MainLayout>
  );
};

export default App;
