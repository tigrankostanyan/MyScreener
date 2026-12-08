'use client';

import React from 'react';
import { ExternalLink, CheckCircle2, Activity } from 'lucide-react';
import type { WalletHistoryAnalysis } from '@/lib/api-market';
import { formatUsdPrice, formatCompact } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';

interface WhaleWalletAnalysisPanelProps {
  selectedWallet: string | null;
  tracingWallet: boolean;
  walletAnalysis: WalletHistoryAnalysis | null;
  shortAddr: (addr?: string) => string;
}

export const WhaleWalletAnalysisPanel: React.FC<WhaleWalletAnalysisPanelProps> = ({
  selectedWallet,
  tracingWallet,
  walletAnalysis,
  shortAddr,
}) => {
  const { t } = useI18n();

  return (
    <div className="flex flex-col min-h-0 overflow-auto bg-primary/30">
      <div className="px-3 py-2 bg-primary/60 border-b border-divider flex items-center justify-between text-[11px]">
        <span className="font-semibold text-main">{t('whale.verificationTitle')}</span>
        {selectedWallet && (
          <a
            href={`https://app.hyperliquid.xyz/explorer/address/${selectedWallet}`}
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline flex items-center gap-1 font-mono text-[10px]"
          >
            <span>{shortAddr(selectedWallet)}</span>
            <ExternalLink size={10} />
          </a>
        )}
      </div>

      {tracingWallet ? (
        <div className="p-8 text-center text-muted">{t('whale.analyzing')}</div>
      ) : !walletAnalysis ? (
        <div className="p-8 text-center text-muted space-y-2">
          <Activity size={24} className="mx-auto opacity-40 text-accent" />
          <div className="text-main font-medium">{t('whale.selectPromptTitle')}</div>
          <div className="text-[11px] max-w-xs mx-auto">{t('whale.selectPromptDesc')}</div>
        </div>
      ) : (
        <div className="p-4 space-y-4">
          <div
            className={`p-3 rounded-lg border ${
              walletAnalysis.verdict === 'NEW_WHALE_ENTRY'
                ? 'bg-bid/10 border-bid/40'
                : walletAnalysis.verdict === 'REPEAT_WHALE'
                  ? 'bg-amber-500/10 border-amber-500/40'
                  : 'bg-surface border-divider'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-white flex items-center gap-1.5">
                <CheckCircle2
                  size={14}
                  className={walletAnalysis.verdict === 'NEW_WHALE_ENTRY' ? 'text-bid' : 'text-amber-400'}
                />
                {walletAnalysis.verdict === 'NEW_WHALE_ENTRY'
                  ? t('whale.verdict.newEntry')
                  : walletAnalysis.verdict === 'REPEAT_WHALE'
                    ? t('whale.verdict.repeatWhale')
                    : t('whale.verdict.routine')}
              </span>
              <Badge tone={walletAnalysis.hasPriorSimilarVolume ? 'yellow' : 'green'}>
                {walletAnalysis.hasPriorSimilarVolume
                  ? t('whale.priorVolumeFound')
                  : t('whale.firstTimeSize')}
              </Badge>
            </div>
            <p className="text-[11px] text-main leading-relaxed">{walletAnalysis.verdictReason}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
            <div className="p-2.5 rounded bg-surface border border-divider">
              <div className="text-[9px] text-muted uppercase">{t('whale.stat.similarFills')}</div>
              <div className="text-sm font-bold text-white mt-0.5">{walletAnalysis.similarVolumeCount}</div>
            </div>
            <div className="p-2.5 rounded bg-surface border border-divider">
              <div className="text-[9px] text-muted uppercase">{t('whale.stat.maxFill')}</div>
              <div className="text-sm font-bold text-accent mt-0.5">${formatCompact(walletAnalysis.maxHistoricalFillUsd, 1)}</div>
            </div>
            <div className="p-2.5 rounded bg-surface border border-divider">
              <div className="text-[9px] text-muted uppercase">{t('whale.stat.avgFill')}</div>
              <div className="text-sm font-bold text-main mt-0.5">${formatCompact(walletAnalysis.avgFillUsd, 1)}</div>
            </div>
            <div className="p-2.5 rounded bg-surface border border-divider">
              <div className="text-[9px] text-muted uppercase">{t('whale.stat.fillsChecked')}</div>
              <div className="text-sm font-bold text-main mt-0.5">{walletAnalysis.totalFillsAnalyzed}</div>
            </div>
          </div>

          {walletAnalysis.openPosition && (
            <div className="p-3 rounded-lg bg-surface border border-divider">
              <div className="text-[10px] font-bold uppercase text-muted mb-1.5">
                {t('whale.openPositionTitle', { coin: walletAnalysis.openPosition.coin })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <div className="flex items-center gap-2">
                  <Badge tone={walletAnalysis.openPosition.side === 'LONG' ? 'green' : 'red'}>
                    {walletAnalysis.openPosition.side}
                    {walletAnalysis.openPosition.leverage ? ` ${walletAnalysis.openPosition.leverage}x` : ''}
                  </Badge>
                  <span className="font-bold text-white text-xs">
                    ${formatCompact(walletAnalysis.openPosition.sizeUsd, 2)}
                  </span>
                </div>
                <div className="text-[11px] text-muted">
                  {t('whale.entry')} <span className="text-main">{formatUsdPrice(walletAnalysis.openPosition.entryPrice)}</span>
                  {' · '}
                  {t('whale.upnl')}{' '}
                  <span className={walletAnalysis.openPosition.unrealizedPnl >= 0 ? 'text-bid font-bold' : 'text-ask font-bold'}>
                    {walletAnalysis.openPosition.unrealizedPnl >= 0 ? '+' : ''}${formatCompact(walletAnalysis.openPosition.unrealizedPnl, 2)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="text-[10px] font-bold uppercase text-muted mb-1.5">
              {t('whale.priorLargeFills', { count: walletAnalysis.recentLargeFills.length })}
            </div>
            <div className="border border-divider rounded-lg overflow-hidden divide-y divide-divider/60 bg-card">
              {walletAnalysis.recentLargeFills.length === 0 ? (
                <div className="p-3 text-center text-muted text-[11px]">{t('whale.noPriorFills')}</div>
              ) : (
                walletAnalysis.recentLargeFills.map((f, idx) => (
                  <div key={`${f.hash}-${idx}`} className="px-3 py-2 flex items-center justify-between font-mono text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{f.coin}</span>
                      <span className="text-muted text-[10px]">{f.side}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-accent">${formatCompact(f.volumeUsd, 1)}</span>
                      <span className="text-muted text-[10px]">{new Date(f.time).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
