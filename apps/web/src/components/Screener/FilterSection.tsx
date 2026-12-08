'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const FILTER_INPUT_CLS =
  'h-9 bg-primary border border-divider rounded-lg px-3 text-main text-xs font-mono placeholder-muted/60 focus:border-accent focus:outline-none w-full';

export const FilterSection: React.FC<{
  title: string;
  activeCount?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, activeCount = 0, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-divider bg-surface/40 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-surface/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white">{title}</span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-accent/15 text-accent text-[11px] font-mono font-bold leading-none">
              {activeCount}
            </span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="px-3.5 pb-3.5 pt-2 border-t border-divider/60 space-y-3.5 bg-card/60">{children}</div>}
    </div>
  );
};
