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
  prefix?: string;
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
  prefix,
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
        className={`flex items-center gap-1.5 h-9 px-3 bg-[#0B0F17] rounded-lg border text-[13px] font-medium transition-colors cursor-pointer ${
          active
            ? `border-accent/50 bg-accent/[0.06] ${activeTextClass} font-semibold`
            : 'border-white/[0.08] text-slate-200 hover:border-white/[0.16] hover:bg-white/[0.03]'
        }`}
      >
        {icon}
        {prefix && <span className="text-slate-500 font-normal">{prefix}:</span>}
        <span>{label}</span>
        <ChevronDown size={13} className={`text-slate-500 ml-0.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-1.5 z-50 min-w-[152px] rounded-xl bg-[#111827] border border-white/[0.08] shadow-2xl p-1 flex flex-col gap-0.5 animate-dropdown-in"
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
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                  isSelected ? 'bg-white/[0.08] text-slate-100 font-semibold' : 'text-slate-300 hover:bg-white/[0.04] hover:text-slate-100'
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
