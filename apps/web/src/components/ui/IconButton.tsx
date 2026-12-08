import React from 'react';

interface IconButtonProps {
  icon: React.ReactNode;
  onClick?: () => void;
  title?: string;
  disabled?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function IconButton({ icon, onClick, title, disabled, className = '', size = 'md' }: IconButtonProps) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`flex items-center justify-center rounded-md bg-surface/90 hover:bg-panel border border-divider/60 hover:border-accent/40 text-muted hover:text-white hover:shadow-[0_0_12px_rgba(37,150,235,0.14)] transition-all duration-200 ease-out cursor-pointer ${
        size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
      } ${disabled ? 'opacity-40 cursor-not-allowed' : ''} ${className}`}
    >
      {icon}
    </button>
  );
}
