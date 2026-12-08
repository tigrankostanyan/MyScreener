import React from 'react';

interface CardProps {
  variant?: 'panel' | 'sub' | 'interactive';
  borderClassName?: string;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

const CARD_VARIANTS = {
  panel: 'bg-card border border-divider rounded-xl transition-colors duration-200',
  sub: 'bg-primary border border-divider rounded-lg transition-colors duration-200',
  interactive:
    'bg-card border border-divider rounded-xl hover:border-accent/50 hover:bg-surface/90 hover:-translate-y-[1px] hover:shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition-all duration-200 ease-out',
} as const;

export function Card({ variant = 'panel', borderClassName, className = '', children, onClick }: CardProps) {
  const variantCls = CARD_VARIANTS[variant];
  const resolvedCls = borderClassName
    ? variantCls.replace('border-divider', borderClassName)
    : variantCls;
  return (
    <div className={`${resolvedCls} ${onClick ? 'cursor-pointer' : ''} ${className}`} onClick={onClick}>
      {children}
    </div>
  );
}
