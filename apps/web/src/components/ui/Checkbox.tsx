'use client';
import React from 'react';
import { Check } from 'lucide-react';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
}) => {
  return (
    <label
      className={`flex items-center space-x-2 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer group'
      } ${className}`}
    >
      <div
        className={`relative flex items-center justify-center w-4 h-4 rounded border transition-colors ${
          checked
            ? 'bg-[#168FD6] border-[#168FD6]'
            : 'bg-card border-divider group-hover:border-[#168FD6]/50'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="absolute opacity-0 w-full h-full cursor-pointer"
        />
        {checked && <Check size={12} className="text-white" strokeWidth={3} />}
      </div>
      {label && <span className="text-xs font-medium text-main">{label}</span>}
    </label>
  );
};
