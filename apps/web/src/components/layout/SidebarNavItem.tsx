import React from 'react';
import { Link } from '@tanstack/react-router';
import { Lock } from 'lucide-react';
import { useActiveWalls, useAlertTriggers } from '@/providers/AppProviders';
import { useI18n } from '@/i18n';
import { TAB_ROUTES, type NavItem } from './sidebarNavConfig';

interface SidebarNavItemProps {
  item: NavItem;
  isLocked: boolean;
  isActive: boolean;
  isCompact: boolean;
  onRef: (el: HTMLAnchorElement | null) => void;
  onLockedClick: (label: string) => void;
  onNavigate?: () => void;
}

export const SidebarNavItem: React.FC<SidebarNavItemProps> = ({
  item,
  isLocked,
  isActive,
  isCompact,
  onRef,
  onLockedClick,
  onNavigate,
}) => {
  const { t } = useI18n();
  const Icon = item.icon;

  const handleClick = (e: React.MouseEvent) => {
    if (isLocked) {
      e.preventDefault();
      e.stopPropagation();
      onLockedClick(item.label);
      return;
    }
    onNavigate?.();
  };

  return (
    <Link
      ref={onRef}
      to={isLocked ? '#' : TAB_ROUTES[item.id]}
      preload={!isLocked ? 'intent' : false}
      onClick={handleClick}
      title={
        isCompact
          ? isLocked
            ? t('nav.upgradeRequiredSuffix', { label: item.label })
            : item.label
          : undefined
      }
      className={`w-full h-10 flex items-center px-3 rounded-lg text-[13px] font-medium transition-colors duration-150 group relative cursor-pointer whitespace-nowrap overflow-hidden ${
        isLocked
          ? 'text-slate-500 hover:text-slate-400 hover:bg-white/[0.03]'
          : isActive
            ? 'text-slate-100 font-semibold'
            : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
      }`}
    >
      <Icon
        size={16}
        className={`shrink-0 transition-colors duration-150 ${
          isLocked ? 'text-slate-600' : isActive ? 'text-accent' : 'text-slate-400 group-hover:text-slate-200'
        }`}
      />
      <div
        className={`ml-3 flex-1 flex items-center justify-between min-w-0 transition-opacity duration-150 ${
          isCompact ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <span className="truncate">{item.label}</span>
        {isLocked && <Lock size={12} className="text-muted/70 shrink-0 ml-1.5" />}
        {!isLocked && item.badge === 'WALLS_BADGE' && <WallsBadge />}
        {!isLocked && item.badge === 'ALERTS_BADGE' && <AlertsBadge />}
      </div>
      {isCompact && isLocked && (
        <span className="absolute top-1.5 right-1.5 text-muted/70">
          <Lock size={10} />
        </span>
      )}
    </Link>
  );
};

function WallsBadge() {
  const activeWalls = useActiveWalls();
  const count = activeWalls.length;
  if (count === 0) return null;
  return (
    <span className="px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums font-semibold bg-accent/15 text-accent">
      {count}
    </span>
  );
}

function AlertsBadge() {
  const alertTriggers = useAlertTriggers();
  const count = alertTriggers.filter((t) => !t.read).length;
  if (count === 0) return null;
  return (
    <span className="px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums font-semibold bg-ask/15 text-ask">
      {count}
    </span>
  );
}
