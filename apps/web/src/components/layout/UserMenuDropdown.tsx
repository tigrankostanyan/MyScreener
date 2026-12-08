import React, { useState } from 'react';
import { User, LogOut, ChevronDown, Settings, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface UserMenuDropdownProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  open: boolean;
  onToggle: () => void;
  user: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  plan: string;
  onNavigateProfile: () => void;
  onOpenPricing: () => void;
  onNavigateSettings: () => void;
  onLogout: () => Promise<void>;
}

export const UserMenuDropdown: React.FC<UserMenuDropdownProps> = ({
  containerRef,
  open,
  onToggle,
  user,
  plan,
  onNavigateProfile,
  onOpenPricing,
  onNavigateSettings,
  onLogout,
}) => {
  const { t } = useI18n();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogoutClick = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    await onLogout();
  };

  return (
    <div ref={containerRef} className="relative z-[9999]">
      <button
        onClick={onToggle}
        className="flex items-center space-x-2 p-1 pl-1.5 pr-2.5 rounded-lg border border-divider bg-surface hover:bg-panel hover:border-accent/40 text-main transition cursor-pointer"
        title={t('controls.userMenuTitle')}
      >
        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-accent to-cyan flex items-center justify-center text-[11px] font-bold text-primary">
          {user?.name ? user.name.slice(0, 1).toUpperCase() : 'U'}
        </div>
        <span className="hidden md:inline font-medium text-xs max-w-[100px] truncate">
          {user?.name || t('controls.accountFallback')}
        </span>
        <ChevronDown size={13} className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          data-dropdown="user"
          className="absolute right-0 mt-2 w-64 bg-card border border-divider rounded-xl shadow-2xl z-[9999] overflow-hidden text-xs animate-dropdown-in"
        >
          <div className="p-3.5 border-b border-divider bg-surface">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-accent to-cyan p-0.5 flex-none">
                <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-xs font-bold text-cyan">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : 'MS'}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-white truncate text-xs">
                  {user?.name || t('controls.memberFallback')}
                </div>
                <div className="text-[11px] text-muted truncate">{user?.email || '—'}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 mt-2.5">
              <Badge tone={plan === 'ADVANCED' ? 'purple' : plan === 'PRO' ? 'blue' : 'neutral'} size="sm">
                {t('controls.tierBadge', { plan })}
              </Badge>
              {user?.role && <Badge tone="cyan" size="sm">{user.role}</Badge>}
            </div>
          </div>

          <div className="p-1.5 space-y-0.5">
            <button
              onClick={onNavigateProfile}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-main hover:bg-surface hover:text-white transition cursor-pointer font-medium"
            >
              <User size={14} className="text-accent" />
              <span>{t('controls.profileBilling')}</span>
            </button>

            <button
              onClick={onOpenPricing}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-main hover:bg-surface hover:text-white transition cursor-pointer font-medium"
            >
              <CreditCard size={14} className="text-cyan" />
              <span>{t('controls.plansSubscriptions')}</span>
            </button>

            <button
              onClick={onNavigateSettings}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-main hover:bg-surface hover:text-white transition cursor-pointer font-medium"
            >
              <Settings size={14} className="text-muted" />
              <span>{t('controls.terminalSettings')}</span>
            </button>
          </div>

          <div className="p-1.5 border-t border-divider bg-surface/50">
            <button
              onClick={handleLogoutClick}
              disabled={isLoggingOut}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-ask hover:bg-ask/15 transition cursor-pointer font-semibold disabled:opacity-50"
            >
              <LogOut size={14} className={isLoggingOut ? 'animate-spin' : ''} />
              <span>{isLoggingOut ? t('controls.loggingOut') : t('controls.logOut')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
