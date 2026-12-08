import React from 'react';
import { Clock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/i18n';
import { DEMO_TICKERS, DEMO_WALLS } from './landingData';

export function TerminalScreenerTab() {
  const { tr } = useI18n();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-white/[0.08] text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <th className="py-2.5 px-3">{tr('Symbol', 'Тикер')}</th>
            <th className="py-2.5 px-3 text-right">{tr('Price', 'Цена')}</th>
            <th className="py-2.5 px-3 text-right">{tr('24h Chg', 'Изм. 24ч')}</th>
            <th className="py-2.5 px-3 text-right hidden sm:table-cell">
              {tr('24h Vol', 'Объём 24ч')}
            </th>
            <th className="py-2.5 px-3 text-right hidden md:table-cell">
              {tr('Funding', 'Фандинг')}
            </th>
            <th className="py-2.5 px-3 text-center">
              {tr('Active Wall', 'Активная стена')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05] font-mono">
          {DEMO_TICKERS.map((row) => (
            <tr key={row.symbol} className="hover:bg-[#168FD6]/[0.05] transition-colors">
              <td className="py-3 px-3 font-sans">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white text-[13px]">{row.symbol}</span>
                  <Badge tone={row.type === 'PERP' ? 'sky' : 'neutral'}>{row.type}</Badge>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">{row.exchange}</span>
                </div>
              </td>
              <td className="py-3 px-3 text-right font-medium text-slate-100 tabular-nums">{row.price}</td>
              <td className="py-3 px-3 text-right">
                <Badge tone={row.up ? 'cyan' : 'neutral'} size="md">{row.change}</Badge>
              </td>
              <td className="py-3 px-3 text-right text-slate-300 hidden sm:table-cell tabular-nums">{row.vol}</td>
              <td className="py-3 px-3 text-right text-[#24C4E8] hidden md:table-cell tabular-nums">{row.funding}</td>
              <td className="py-3 px-3 text-center">
                <Badge
                  tone={
                    row.wallTone === 'green'
                      ? 'cyan'
                      : row.wallTone === 'yellow'
                        ? 'blue'
                        : 'neutral'
                  }
                  size="md"
                  className="gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {row.wall === 'BID WALL'
                    ? tr('BID WALL', 'СТЕНА BID')
                    : row.wall === 'ASK WALL'
                      ? tr('ASK WALL', 'СТЕНА ASK')
                      : tr('FORMING', 'ФОРМИРУЕТСЯ')}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TerminalWallsTab() {
  const { tr } = useI18n();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-white/[0.08] text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            <th className="py-2.5 px-3">{tr('Instrument', 'Инструмент')}</th>
            <th className="py-2.5 px-3">{tr('Side', 'Сторона')}</th>
            <th className="py-2.5 px-3 text-right">{tr('Wall Price', 'Цена стены')}</th>
            <th className="py-2.5 px-3 text-right">{tr('Dist', 'Дист.')}</th>
            <th className="py-2.5 px-3 text-right">{tr('Liquidity', 'Ликвидность')}</th>
            <th className="py-2.5 px-3 text-center hidden sm:table-cell">
              {tr('State', 'Статус')}
            </th>
            <th className="py-2.5 px-3 text-center hidden md:table-cell">
              {tr('Duration', 'Время')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05] font-mono">
          {DEMO_WALLS.map((w, idx) => (
            <tr key={idx} className="hover:bg-[#168FD6]/[0.05] transition-colors">
              <td className="py-3 px-3 font-sans">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white text-[13px]">{w.symbol}</span>
                  <Badge tone="neutral">{w.exchange}</Badge>
                  <Badge tone="sky">{w.type}</Badge>
                </div>
              </td>
              <td className="py-3 px-3">
                <Badge tone={w.side === 'BID' ? 'cyan' : 'blue'} bordered>{w.side}</Badge>
              </td>
              <td className="py-3 px-3 text-right font-medium text-slate-100">{w.price}</td>
              <td className="py-3 px-3 text-right font-medium text-[#24C4E8]">{w.dist}</td>
              <td className="py-3 px-3 text-right font-semibold text-white">{w.vol}</td>
              <td className="py-3 px-3 text-center hidden sm:table-cell">
                <Badge tone={w.state === 'CONFIRMED' ? 'cyan' : 'sky'} bordered>
                  {w.state === 'CONFIRMED'
                    ? tr('CONFIRMED', 'ПОДТВЕРЖДЕНА')
                    : tr('FORMING', 'ФОРМИРУЕТСЯ')}
                </Badge>
              </td>
              <td className="py-3 px-3 text-center text-slate-400 hidden md:table-cell">
                <span className="inline-flex items-center gap-1">
                  <Clock size={11} />
                  {w.duration}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
