import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export function Toggle({ checked, onChange, size = 'md', ariaLabel }: ToggleProps) {
  const md = size === 'md';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center rounded-full transition-colors duration-200 ease-out ${
        md ? 'h-6 w-11' : 'h-5 w-9'
      } ${checked ? 'bg-accent shadow-[0_0_10px_rgba(37,150,235,0.35)]' : 'bg-panel'}`}
    >
      <span
        className={`inline-block transform rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          md ? 'h-4 w-4' : 'h-3.5 w-3.5'
        } ${checked ? (md ? 'translate-x-6' : 'translate-x-4') : (md ? 'translate-x-1' : 'translate-x-1')}`}
      />
    </button>
  );
}
