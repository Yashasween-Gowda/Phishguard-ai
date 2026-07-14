import React from 'react';

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const normalized = status.toUpperCase();
  
  let bg = 'bg-gray-800/50';
  let text = 'text-gray-400';
  let border = 'border-gray-700/50';

  if (normalized === 'SAFE' || normalized === 'LOW' || normalized === 'CLEAN') {
    bg = 'bg-emerald-500/10';
    text = 'text-emerald-400';
    border = 'border-emerald-500/20';
  } else if (normalized === 'MEDIUM') {
    bg = 'bg-amber-500/10';
    text = 'text-amber-400';
    border = 'border-amber-500/20';
  } else if (normalized === 'PHISHING' || normalized === 'HIGH' || normalized === 'CRITICAL' || normalized === 'THREAT') {
    bg = 'bg-red-500/10';
    text = 'text-red-400';
    border = 'border-red-500/20';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${bg} ${text} ${border}`}>
      {status}
    </span>
  );
};
