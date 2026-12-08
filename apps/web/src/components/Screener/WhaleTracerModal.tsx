'use client';

import React, { useEffect, useState } from 'react';
import { X, Radar, Search, ShieldAlert, RefreshCw } from 'lucide-react';
import { fetchWhaleTrades, traceWallet, type WhaleTradeItem, type WalletHistoryAnalysis } from '@/lib/api-market';
import { formatUsdPrice, formatCompact } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { WhaleWalletAnalysisPanel } from './WhaleWalletAnalysisPanel';

interface WhaleTracerModalProps {
  symbol: string | null;
  onClose: () => void;
}

const MIN_VOL_OPTIONS = [5_000, 10_000, 25_000, 50_000, 100_000, 250_000];

const shortAddr = (addr?: string) => (addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '--');

export const WhaleTracerModal: React.FC<WhaleTracerModalProps> = ({ symbol, onClose }) => {
  const { t } = useI18n();
  const [minVolumeUsd, setMinVolumeUsd] = useState(10_000);
  const [loading, setLoading] = useState(false);
  const [coin, setCoin] = useState('');
  const [trades, setTrades] = useState<WhaleTradeItem[]>([]);
  const [note, setNote] = useState<string | undefined>(undefined);

  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [tracingWallet, setTracingWallet] = useState(false);
  const [walletAnalysis, setWalletAnalysis] = useState<WalletHistoryAnalysis | null>(null);

  const loadWhales = async (sym: string, minVol: number) => {
    setLoading(true);
    setWalletAnalysis(null);
    setSelectedWallet(null);
    try {
      const res = await fetchWhaleTrades(sym, minVol);
      setCoin(res.coin);
      setTrades(res.trades);
      setNote(res.note);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!symbol) return;
    loadWhales(symbol, minVolumeUsd);
  }, [symbol, minVolumeUsd]);

  useEffect(() => {
    if (!symbol) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [symbol, onClose]);

  if (!symbol) return null;

  const handleTrace = async (trade: WhaleTradeItem) => {
    const addr = trade.aggressorWallet || trade.buyer || trade.seller;
    if (!addr) return;
    setSelectedWallet(addr);
    setTracingWallet(true);
    setWalletAnalysis(null);
    try {
      const analysis = await traceWallet(addr, trade.coin, trade.volumeUsd);
      setWalletAnalysis(analysis);
    } finally {
      setTracingWallet(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4 select-none animate-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[88vh] bg-card border border-divider rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs animate-modal-in"
      >
        <div className="px-4 py-3 border-b border-divider bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-accent/15 border border-accent/30 text-accent">
              <Radar size={16} />
            </div>
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <span>{t('whale.title')}</span>
                <Badge tone="cyan">{coin || symbol}</Badge>
              </div>
              <div className="text-[11px] text-muted">{t('whale.subtitle')}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-primary border border-divider rounded px-2 py-1">
              <span className="text-[10px] text-muted">{t('whale.minSize')}</span>
              {MIN_VOL_OPTIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setMinVolumeUsd(v)}
                  className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold cursor-pointer transition ${
                    minVolumeUsd === v ? 'bg-accent text-white' : 'text-muted hover:text-white'
                  }`}
                >
                  ${v >= 1000 ? `${v / 1000}k` : v}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadWhales(symbol, minVolumeUsd)}
              className="p-1.5 rounded bg-primary border border-divider text-muted hover:text-white cursor-pointer"
              title={t('whale.refreshTitle')}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-panel text-muted hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-divider overflow-hidden">
          <div className="flex flex-col min-h-0 overflow-hidden">
            <div className="px-3 py-2 bg-primary/60 border-b border-divider flex items-center justify-between text-[11px]">
              <span className="font-semibold text-main">{t('whale.largeTrades', { count: trades.length })}</span>
              <span className="text-muted">{t('whale.clickToTrace')}</span>
            </div>

            <div className="flex-1 overflow-auto divide-y divide-divider/60">
              {loading ? (
                <div className="p-8 text-center text-muted">{t('whale.scanning')}</div>
              ) : trades.length === 0 ? (
                <div className="p-8 text-center text-muted space-y-2">
                  <ShieldAlert size={22} className="mx-auto opacity-50 text-amber-400" />
                  <div className="text-main font-medium">{note || t('whale.emptyDefault')}</div>
                  <div className="text-[11px] text-muted max-w-sm mx-auto">{t('whale.cexNote')}</div>
                </div>
              ) : (
                trades.map((trade) => {
                  const wallet = trade.aggressorWallet || trade.buyer || trade.seller;
                  const isSelected = wallet && wallet === selectedWallet;
                  return (
                    <div
                      key={`${trade.hash}-${trade.time}-${trade.volumeUsd}`}
                      onClick={() => handleTrace(trade)}
                      className={`px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition ${
                        isSelected ? 'bg-accent/15' : 'hover:bg-surface/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={trade.side === 'BUY' ? 'green' : 'red'} size="sm">
                            {trade.side}
                          </Badge>
                          <span className="font-mono font-bold text-white text-xs">
                            ${formatCompact(trade.volumeUsd, 2)}
                          </span>
                          <span className="font-mono text-muted text-[10px]">
                            @ {formatUsdPrice(trade.price)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-muted">
                          <span>{t('whale.walletPrefix')} <span className="text-accent">{shortAddr(wallet)}</span></span>
                          <span>·</span>
                          <span>{new Date(trade.time).toLocaleTimeString()}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="px-2.5 py-1 rounded bg-surface hover:bg-accent text-main hover:text-white border border-divider hover:border-accent font-semibold text-[10px] flex items-center gap-1 shrink-0 cursor-pointer transition"
                      >
                        <Search size={11} />
                        <span>{t('whale.traceWallet')}</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <WhaleWalletAnalysisPanel
            selectedWallet={selectedWallet}
            tracingWallet={tracingWallet}
            walletAnalysis={walletAnalysis}
            shortAddr={shortAddr}
          />
        </div>
      </div>
    </div>
  );
};
