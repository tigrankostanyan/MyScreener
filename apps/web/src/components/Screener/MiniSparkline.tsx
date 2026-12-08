'use client';

import React, { useMemo } from 'react';
import type { MarketTicker } from '@/types/index';

interface MiniSparklineProps {
  ticker: MarketTicker;
  width?: number;
  height?: number;
  isPositive: boolean;
}

export const MiniSparkline: React.FC<MiniSparklineProps> = React.memo(
  ({ ticker, width = 92, height = 28, isPositive }) => {
    const { linePath, areaPath } = useMemo(() => {
      let pts = ticker.sparkline;
      if (!pts || pts.length < 3) {
        const last = ticker.lastPrice || 1;
        const pct = ticker.percentageChange || 0;
        const open = pct !== -100 ? last / (1 + pct / 100) : last;
        const high = Math.max(ticker.high24h || last, open, last);
        const low = Math.min(ticker.low24h || last, open, last);
        const mid1 = open + (last - open) * 0.25 + (isPositive ? -(open - low) * 0.35 : (high - open) * 0.35);
        const mid2 = open + (last - open) * 0.55 + (isPositive ? (high - last) * 0.35 : -(last - low) * 0.35);
        const mid3 = open + (last - open) * 0.8 + (isPositive ? -(last - low) * 0.15 : (high - last) * 0.15);
        pts = [open, (open + mid1) / 2, mid1, (mid1 + mid2) / 2, mid2, (mid2 + mid3) / 2, mid3, last];
      }

      let min = Infinity;
      let max = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i] < min) min = pts[i];
        if (pts[i] > max) max = pts[i];
      }
      const range = max - min || 1;
      const padY = 2;
      const usableH = height - padY * 2;
      const stepX = pts.length > 1 ? width / (pts.length - 1) : width;

      const coords = pts.map((v, i) => {
        const x = +(i * stepX).toFixed(1);
        const y = +(padY + usableH - ((v - min) / range) * usableH).toFixed(1);
        return `${x},${y}`;
      });

      const line = `M${coords.join(' L')}`;
      const area = `${line} L${width},${height} L0,${height} Z`;
      return { linePath: line, areaPath: area };
    }, [ticker.sparkline, ticker.lastPrice, ticker.percentageChange, ticker.high24h, ticker.low24h, width, height, isPositive]);

    const strokeColor = isPositive ? '#0ECB81' : '#F6465D';
    const fillColor = isPositive ? 'rgba(14, 203, 129, 0.14)' : 'rgba(246, 70, 93, 0.14)';

    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible block"
        aria-hidden="true"
      >
        <path d={areaPath} fill={fillColor} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  },
);

MiniSparkline.displayName = 'MiniSparkline';
