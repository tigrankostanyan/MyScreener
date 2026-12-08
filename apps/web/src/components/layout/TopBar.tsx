'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { RightControls } from './RightControls';
import { useI18n } from '@/i18n';

interface TopBarProps {
  onOpenMobileMenu?: () => void;
}

export const TopBar: React.FC<TopBarProps> = React.memo(({ onOpenMobileMenu }) => {
  const { t } = useI18n();
  return (
    <header className="h-14 border-b border-white/[0.06] bg-primary px-3 sm:px-4 flex items-center justify-between gap-3 text-xs select-none relative z-[80] flex-none transition-colors">
      <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-md">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg bg-surface border border-divider text-muted hover:text-white hover:border-accent/40 transition-colors shrink-0 cursor-pointer"
            aria-label={t('nav.openMenu')}
            title={t('nav.openMenu')}
          >
            <Menu size={16} />
          </button>
        )}
        <SearchBar />
      </div>

      <RightControls />
    </header>
  );
});

TopBar.displayName = 'TopBar';
