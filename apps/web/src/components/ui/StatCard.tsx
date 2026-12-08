import React from 'react';

interface StatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: string;
  size?: 'lg' | 'xl';
  borderClassName?: string;
  className?: string;
}

export function StatCard({ label, value, sub, accent = 'text-slate-100', size = 'lg', borderClassName, className = '' }: StatCardProps) {
  return (
    <div className={`bg-card px-4 py-3.5 rounded-xl border ${borderClassName || 'border-white/[0.06]'} ${className}`}>
      <div className="text-xs text-slate-400 font-medium">{label}</div>
      <div className={`${size === 'xl' ? 'text-2xl' : 'text-xl'} font-semibold tracking-tight font-mono tabular-nums mt-1.5 ${accent}`}>{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-1 tabular-nums">{sub}</div>}
    </div>
  );
}
