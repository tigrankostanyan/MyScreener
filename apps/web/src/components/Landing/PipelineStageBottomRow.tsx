import React from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Bell, Send, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '@/i18n';
import { PIPELINE_L2_LEVELS } from './liveSignalPipelineData';
import { StageHeader } from './PipelineStageTopRow';

interface PipelineStageBottomRowProps {
  activeStage: number;
  primaryCtaTo: string;
  onSelectStage: (stage: number) => void;
  cardShellClass: (stageIdx: number) => string;
}

export function PipelineStageBottomRow({
  activeStage,
  primaryCtaTo,
  onSelectStage,
  cardShellClass,
}: PipelineStageBottomRowProps) {
  const { t, tr } = useI18n();

  const alertRows = [
    {
      channel: 'TELEGRAM',
      msg: tr('BTCUSDT $6.42M Bid Wall Confirmed', 'BTCUSDT: подтверждена стена Bid $6.42M'),
      latency: tr('38ms', '38 мс'),
    },
    {
      channel: 'WEBHOOK',
      msg: tr(
        'SOLUSDT Volume Spike 4.2x · HMAC 200 OK',
        'SOLUSDT: всплеск объёма 4.2x · HMAC 200 OK'
      ),
      latency: tr('41ms', '41 мс'),
    },
    {
      channel: 'TELEGRAM',
      msg: tr('ETHUSDT Funding Anomaly +0.031%', 'ETHUSDT: аномалия фандинга +0.031%'),
      latency: tr('44ms', '44 мс'),
    },
  ];

  return (
    <>
      <div
        onMouseEnter={() => onSelectStage(2)}
        className={`lg:col-span-6 lg:-mt-8 ${cardShellClass(2)}`}
      >
        <span
          aria-hidden="true"
          className={`hidden lg:flex absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full items-center justify-center border transition-all duration-500 ${
            activeStage === 2
              ? 'bg-[#041122] border-[#24C4E8] shadow-[0_0_16px_rgba(36,196,232,0.85)]'
              : 'bg-[#050A14] border-white/15'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeStage === 2 ? 'bg-[#BCEFFF]' : 'bg-slate-600'
            }`}
          />
        </span>

        <StageHeader
          code="03"
          tag={tr('Order Book Depth', 'Глубина стакана')}
          title={tr('Symbol L2 Focus & Imbalance', 'Фокус L2 и дисбаланс стакана')}
          description={tr(
            'Inspect live depth ladders, whale tracer prints, and bid/ask pressure in zero visual clutter.',
            'Изучайте стакан ордеров L2, ленту крупных сделок и давление bid/ask без визуального шума.'
          )}
          isActive={activeStage === 2}
        />

        <div className="rounded-2xl bg-[#040914]/90 border border-white/[0.07] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#24C4E8]/15 border border-[#24C4E8]/30 flex items-center justify-center text-[#BCEFFF]">
                <SlidersHorizontal size={12} />
              </span>
              <span className="text-xs font-semibold text-white">
                {tr('L2 Order Book Ladder', 'Стакан ордеров L2')}
              </span>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#24C4E8]">
              {tr('68.4% BID IMBALANCE', '68.4% ДИСБАЛАНС BID')}
            </span>
          </div>

          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden flex mb-4">
            <motion.div
              className="h-full bg-gradient-to-r from-[#168FD6] to-[#24C4E8] shadow-[0_0_12px_rgba(36,196,232,0.5)]"
              animate={{ width: activeStage === 2 ? ['66%', '70%', '68.4%'] : '68.4%' }}
              transition={{ duration: 2.2, ease: 'easeInOut' }}
            />
            <div className="h-full flex-1 bg-rose-500/40" />
          </div>

          <div className="space-y-1.5 font-mono text-[11px]">
            {PIPELINE_L2_LEVELS.map((lvl) => (
              <div
                key={lvl.price}
                className="relative flex items-center justify-between rounded-lg px-2.5 py-1.5 overflow-hidden bg-white/[0.02]"
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 transition-all duration-700 ${
                    lvl.bid ? 'bg-[#24C4E8]/15' : 'bg-rose-500/12'
                  }`}
                  style={{ width: lvl.width }}
                />
                <span
                  className={`relative z-10 font-semibold ${
                    lvl.bid ? 'text-[#BCEFFF]' : 'text-rose-300'
                  }`}
                >
                  ${lvl.price}
                </span>
                <span className="relative z-10 text-slate-300">{lvl.size}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <span className="text-xs font-mono text-slate-400">
            {tr('Real-time L2 depth streaming', 'Поток глубины L2 в реальном времени')}
          </span>
          <Link
            to={primaryCtaTo}
            className="ms-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold shrink-0"
          >
            <span>{t('landing.cta.openTerminal')}</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      <div
        onMouseEnter={() => onSelectStage(3)}
        className={`lg:col-span-6 lg:mt-10 ${cardShellClass(3)}`}
      >
        <span
          aria-hidden="true"
          className={`hidden lg:flex absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full items-center justify-center border transition-all duration-500 ${
            activeStage === 3
              ? 'bg-[#041122] border-[#24C4E8] shadow-[0_0_16px_rgba(36,196,232,0.85)]'
              : 'bg-[#050A14] border-white/15'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeStage === 3 ? 'bg-[#BCEFFF]' : 'bg-slate-600'
            }`}
          />
        </span>

        <StageHeader
          code="04"
          tag={tr('< 50ms Delivery', 'Доставка < 50 мс')}
          title={tr('Instant Telegram & Webhooks', 'Мгновенный Telegram и вебхуки')}
          description={tr(
            'Route custom wall-formation, spoofing, and breakout triggers directly to your desk in under 50ms.',
            'Отправляйте сигналы формирования стен, спуфинга и пробоев напрямую в ваш деск быстрее 50 мс.'
          )}
          isActive={activeStage === 3}
        />

        <div className="rounded-2xl bg-[#040914]/90 border border-white/[0.07] p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#24C4E8]/15 border border-[#24C4E8]/30 flex items-center justify-center text-[#BCEFFF]">
                <Bell size={12} />
              </span>
              <span className="text-xs font-semibold text-white">
                {tr('Alert Dispatch Stream', 'Поток отправки алертов')}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#24C4E8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#24C4E8] animate-pulse" />
              {tr('< 50ms', '< 50 мс')}
            </span>
          </div>

          {alertRows.map((alert, idx) => {
            const isLiveHit = idx === 0 && activeStage === 3;
            return (
              <div
                key={alert.msg}
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 border transition-all duration-500 ${
                  isLiveHit
                    ? 'bg-[#24C4E8]/[0.11] border-[#24C4E8]/45 shadow-[0_0_24px_rgba(36,196,232,0.18)]'
                    : 'bg-white/[0.025] border-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isLiveHit
                        ? 'bg-[#24C4E8]/25 border border-[#24C4E8]/50 text-[#BCEFFF]'
                        : 'bg-[#168FD6]/15 border border-[#24C4E8]/25 text-[#24C4E8]'
                    }`}
                  >
                    <Send size={11} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[9px] font-mono uppercase tracking-wider text-[#24C4E8]">
                      {alert.channel}
                    </div>
                    <div className="text-xs text-slate-200 font-medium truncate">
                      {alert.msg}
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-[10px] shrink-0 ${
                    isLiveHit ? 'text-[#BCEFFF] font-semibold' : 'text-slate-400'
                  }`}
                >
                  {alert.latency}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
