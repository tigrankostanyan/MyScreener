import React, { useState } from 'react';
import {
  ShieldAlert,
  Plus
} from 'lucide-react';
import type { AlertRule, AlertTrigger } from '@/types/index';
import { PageHeader } from '@/components/ui/PageHeader';
import { AlertCreateForm } from './AlertCreateForm';
import { AlertRulesList } from './AlertRulesList';
import { AlertTriggerFeed } from './AlertTriggerFeed';
import { useI18n } from '@/i18n';

interface AlertManagerProps {
  rules: AlertRule[];
  triggers: AlertTrigger[];
  onSaveRule: (rule: Partial<AlertRule>) => Promise<void>;
  onDeleteRule: (id: string) => Promise<void>;
  onMarkRead: (id?: string) => Promise<void>;
  onClearTriggers: () => Promise<void>;
  onTestSimulation: () => Promise<void>;
}

export const AlertManager: React.FC<AlertManagerProps> = ({
  rules,
  triggers,
  onSaveRule,
  onDeleteRule,
  onMarkRead,
  onClearTriggers,
  onTestSimulation,
}) => {
  const { t } = useI18n();
  const [activeSubTab, setActiveSubTab] = useState<'rules' | 'triggers'>('rules');
  const [isCreating, setIsCreating] = useState(false);

  const unreadCount = triggers.filter(t => !t.read).length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none">
      <div className="flex-none">
        <PageHeader
          icon={<ShieldAlert size={18} />}
          title={t('alerts.title')}
          subtitle={t('alerts.subtitle')}
          actions={
            <div className="flex items-center gap-2">
              <div className="flex bg-primary rounded-md p-0.5 border border-divider">
                <button
                  onClick={() => setActiveSubTab('rules')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    activeSubTab === 'rules' ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-white'
                  }`}
                >
                  {t('alerts.tab.rules', { count: rules.length })}
                </button>
                <button
                  onClick={() => setActiveSubTab('triggers')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    activeSubTab === 'triggers' ? 'bg-panel text-white font-semibold' : 'text-muted hover:text-white'
                  }`}
                >
                  <span>{t('alerts.tab.triggers')}</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 rounded-full bg-ask text-white text-[10px] font-bold tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </div>

              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-accent hover:bg-accent/90 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                <Plus size={14} />
                <span>{t('alerts.newRule')}</span>
              </button>
            </div>
          }
        />
      </div>

      <div className="flex-1 overflow-auto min-h-0 p-4">
        {isCreating && (
          <AlertCreateForm
            onClose={() => setIsCreating(false)}
            onSave={onSaveRule}
          />
        )}

        {activeSubTab === 'rules' && !isCreating && (
          <AlertRulesList
            rules={rules}
            onToggleRule={(rule) => onSaveRule({ ...rule, enabled: !rule.enabled })}
            onDeleteRule={onDeleteRule}
            onCreateClick={() => setIsCreating(true)}
          />
        )}

        {activeSubTab === 'triggers' && (
          <AlertTriggerFeed
            triggers={triggers}
            onMarkRead={onMarkRead}
            onClearTriggers={onClearTriggers}
          />
        )}
      </div>
    </div>
  );
};
