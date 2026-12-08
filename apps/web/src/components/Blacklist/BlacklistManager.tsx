import React, { useState } from 'react';
import { Ban, Plus, Trash2 } from 'lucide-react';
import type { BlacklistEntry } from '@/types/index';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/IconButton';
import { Select } from '@/components/ui/Select';
import { useI18n } from '@/i18n';

const condInputCls =
  'w-full bg-primary border border-divider rounded px-2.5 py-1.5 focus:border-[#168FD6] focus:outline-none';

interface BlacklistManagerProps {
  entries: BlacklistEntry[];
  onAddEntry: (entry: Omit<BlacklistEntry, 'id' | 'addedAt'>) => Promise<void>;
  onRemoveEntry: (id: string) => Promise<void>;
}

export const BlacklistManager: React.FC<BlacklistManagerProps> = ({
  entries = [],
  onAddEntry,
  onRemoveEntry
}) => {
  const { t, locale } = useI18n();
  const safeEntries = Array.isArray(entries) ? entries : [];
  const [symbol, setSymbol] = useState('');
  const [exchange, setExchange] = useState('');
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState<'CRYPTO' | 'STOCKS'>('CRYPTO');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() && !exchange.trim()) return;

    await onAddEntry({
      symbol: symbol.trim().toUpperCase() || undefined,
      exchange: (exchange.trim().toUpperCase() || undefined) as BlacklistEntry['exchange'],
      reason: reason.trim() || t('blacklist.defaultReason'),
      category
    });

    setSymbol('');
    setExchange('');
    setReason('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-primary select-none text-xs">
      <div className="flex-none">
        <PageHeader
          icon={<Ban size={20} />}
          iconClassName="p-2 rounded bg-ask/10 border border-[#F6465D]/30 text-ask"
          title={t('blacklist.title')}
          subtitle={t('blacklist.subtitle')}
        />
      </div>

      <div className="flex-1 overflow-auto min-h-0 p-4 space-y-6">
        <Card className="p-4">
          <div className="text-xs font-bold text-white uppercase tracking-wider mb-3">
            {t('blacklist.addCardTitle')}
          </div>
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <FormField label={t('blacklist.symbolLabel')}>
              <input
                type="text"
                placeholder={t('blacklist.symbolPlaceholder')}
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className={`${condInputCls} text-white font-mono uppercase`}
              />
            </FormField>

            <FormField label={t('blacklist.exchangeLabel')}>
              <input
                type="text"
                placeholder={t('blacklist.exchangePlaceholder')}
                value={exchange}
                onChange={(e) => setExchange(e.target.value)}
                className={`${condInputCls} text-white font-mono uppercase`}
              />
            </FormField>

            <FormField label={t('blacklist.categoryLabel')}>
              <Select
                value={category}
                onChange={(val) => setCategory(val as 'CRYPTO' | 'STOCKS')}
                options={[
                  { value: 'CRYPTO', label: t('blacklist.category.crypto') },
                  { value: 'STOCKS', label: t('blacklist.category.stocks') }
                ]}
              />
            </FormField>

            <FormField label={t('blacklist.reasonLabel')}>
              <input
                type="text"
                placeholder={t('blacklist.reasonPlaceholder')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={`${condInputCls} text-white`}
              />
            </FormField>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-1.5 rounded bg-ask hover:bg-ask/90 text-white font-bold transition flex items-center justify-center space-x-1.5 shadow"
              >
                <Plus size={14} />
                <span>{t('blacklist.addButton')}</span>
              </button>
            </div>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="p-3 border-b border-divider bg-surface flex items-center justify-between">
            <span className="font-bold text-main text-xs">
              {t('blacklist.activeFilters', { count: safeEntries.length })}
            </span>
            <span className="text-[10px] text-muted">{t('blacklist.pipelineNote')}</span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-card text-[10px] font-bold text-muted uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-4">{t('blacklist.col.target')}</th>
                <th className="py-2.5 px-4">{t('blacklist.col.exchange')}</th>
                <th className="py-2.5 px-4">{t('blacklist.col.category')}</th>
                <th className="py-2.5 px-4">{t('blacklist.col.reason')}</th>
                <th className="py-2.5 px-4 text-right">{t('blacklist.col.addedAt')}</th>
                <th className="py-2.5 px-4 text-center w-12">{t('blacklist.col.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider font-mono text-[11px]">
              {safeEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted font-sans text-xs">
                    {t('blacklist.empty')}
                  </td>
                </tr>
              ) : (
                safeEntries.map(entry => (
                  <tr key={entry.id} className="hover:bg-surface transition">
                    <td className="py-3 px-4 font-bold text-ask">
                      {entry.symbol || t('blacklist.allSymbols')}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone="neutral">{entry.exchange || t('blacklist.allExchanges')}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone="blue">
                        {entry.category === 'CRYPTO'
                          ? t('blacklist.category.crypto')
                          : entry.category === 'STOCKS'
                            ? t('blacklist.category.stocks')
                            : t('blacklist.category.all')}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-main font-sans">
                      {entry.reason || '--'}
                    </td>
                    <td className="py-3 px-4 text-right text-muted">
                      {entry.addedAt
                        ? new Date(entry.addedAt).toLocaleDateString(locale === 'ru' ? 'ru-RU' : undefined)
                        : '--'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <IconButton
                        size="sm"
                        onClick={() => onRemoveEntry(entry.id)}
                        title={t('blacklist.removeTitle')}
                        icon={<Trash2 size={14} />}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
};
