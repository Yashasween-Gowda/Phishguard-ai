import React from 'react';

interface GlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'indigo' | 'purple' | 'cyan' | 'red' | 'emerald';
}

export const GlowCard: React.FC<GlowCardProps> = ({ 
  children, 
  className = '', 
  glowColor = 'indigo' 
}) => {
  const glowStyles = {
    indigo: 'hover:border-indigo-500/30 hover:shadow-indigo-500/10',
    purple: 'hover:border-purple-500/30 hover:shadow-purple-500/10',
    cyan: 'hover:border-cyan-500/30 hover:shadow-cyan-500/10',
    red: 'hover:border-red-500/30 hover:shadow-red-500/10',
    emerald: 'hover:border-emerald-500/30 hover:shadow-emerald-500/10',
  };

  return (
    <div className={`glass-panel p-6 rounded-2xl bg-slate-950/40 backdrop-blur-xl border border-white/5 shadow-2xl transition-all duration-300 ${glowStyles[glowColor]} ${className}`}>
      {children}
    </div>
  );
};
