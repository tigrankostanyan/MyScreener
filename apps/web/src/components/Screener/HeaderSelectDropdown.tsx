'use client';

import React from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface HeaderSelectDropdownProps<T extends string> {
  menuRef: React.RefObject<HTMLDivElement | null>;
  isOpen: boolean;
  onToggle: () => void;
  active: boolean;
  activeTextClass: string;
  icon: React.ReactNode;
  label: string;
  options: readonly T[];
  selected: T;
  getLabel: (value: T) => string;
  onSelect: (value: T) => void;
}

export function HeaderSelectDropdown<T extends string>({
  menuRef,
  isOpen,
  onToggle,
  active,
  activeTextClass,
  icon,
  label,
  options,
  selected,
  getLabel,
  onSelect,
}: HeaderSelectDropdownProps<T>) {
  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex items-center gap-1.5 px-2.5 py-1 bg-primary rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
          active ? `border-accent/60 ${activeTextClass} font-semibold` : 'border-divider text-main hover:border-accent/40'
        }`}
      >
        {icon}
        <span>{label}</span>
        <ChevronDown size={12} className={`text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-1.5 z-50 min-w-[140px] rounded-xl bg-[#111318] border border-white/10 shadow-2xl p-1 flex flex-col gap-0.5"
        >
          {options.map((opt) => {
            const isSelected = selected === opt;
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => onSelect(opt)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  isSelected ? 'bg-white/10 text-white font-semibold' : 'text-main/90 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{getLabel(opt)}</span>
                {isSelected && <Check size={14} className="text-bid shrink-0" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
