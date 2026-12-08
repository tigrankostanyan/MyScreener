import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  id?: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  id,
}) => {
  const trackClasses = size === 'sm' ? 'w-9 h-5' : 'w-10 h-[22px]';
  const thumbClasses =
    size === 'sm'
      ? `w-3.5 h-3.5 ${checked ? 'translate-x-[18px]' : 'translate-x-[3px]'}`
      : `w-4 h-4 ${checked ? 'translate-x-[21px]' : 'translate-x-[3px]'}`;

  const toggle = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex items-center shrink-0 rounded-full border transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#24C4E8]/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${trackClasses} ${
        checked
          ? 'bg-[#168FD6] border-[#24C4E8]/60 shadow-[0_0_12px_rgba(36,196,232,0.28)]'
          : 'bg-[#0B0F17] border-white/[0.12] hover:border-white/[0.22]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-200 ${thumbClasses}`}
      />
    </button>
  );

  if (!label && !description) {
    return toggle;
  }

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
      onClick={() => !disabled && onChange(!checked)}
    >
      <div onClick={(e) => e.stopPropagation()}>{toggle}</div>
      <div className="leading-tight">
        {label && <div className="text-[13px] font-medium text-slate-200">{label}</div>}
        {description && <div className="text-xs text-slate-400 mt-0.5">{description}</div>}
      </div>
    </div>
  );
};
