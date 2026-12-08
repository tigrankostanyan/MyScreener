import React from 'react';

interface PageHeaderProps {
  icon?: React.ReactNode;
  iconClassName?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  icon,
  iconClassName = 'text-accent',
  title,
  subtitle,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`px-4 py-3 border-b border-divider bg-card flex flex-wrap items-center justify-between gap-3 flex-none ${className}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <div className={`${iconClassName} flex items-center justify-center shrink-0`}>{icon}</div>}
        <div className="min-w-0">
          <h1 className="text-[15px] font-bold text-white tracking-tight truncate">{title}</h1>
          {subtitle && <p className="text-xs text-muted truncate mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
