import React from 'react';
import { GlowCard } from './GlowCard';

interface TelemetryCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  subtitle?: string;
  glowColor?: 'indigo' | 'purple' | 'cyan' | 'red' | 'emerald';
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  glowColor = 'indigo'
}) => {
  return (
    <GlowCard glowColor={glowColor} className="flex items-center gap-5">
      <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-slate-300">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</p>
        <h3 className="text-2xl font-extrabold text-white mt-1 select-all">{value}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </GlowCard>
  );
};
