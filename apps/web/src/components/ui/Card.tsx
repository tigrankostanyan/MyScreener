import React from 'react';

interface CardProps {
  variant?: 'panel' | 'sub' | 'interactive';
  borderClassName?: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

const CARD_VARIANTS = {
  panel: 'bg-card border border-white/[0.06] rounded-xl transition-colors duration-200',
  sub: 'bg-primary border border-white/[0.06] rounded-lg transition-colors duration-200',
  interactive:
    'bg-card border border-white/[0.06] rounded-xl hover:border-white/[0.12] hover:bg-surface/90 hover:-translate-y-[1px] hover:shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition-all duration-200 ease-out',
} as const;

export function Card({ variant = 'panel', borderClassName, className = '', children, onClick }: CardProps) {
  const variantCls = CARD_VARIANTS[variant];
  const resolvedCls = borderClassName
    ? variantCls.replace('border-white/[0.06]', borderClassName)
    : variantCls;
  return (
    <div className={`${resolvedCls} ${onClick ? 'cursor-pointer' : ''} ${className}`} onClick={onClick}>
      {children}
    </div>
  );
}
