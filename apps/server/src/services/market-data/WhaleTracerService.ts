export interface WhaleTradeItem {
  hash: string;
  coin: string;
  side: 'BUY' | 'SELL';
  price: number;
  size: number;
  volumeUsd: number;
  time: number;
  buyer?: string;
  seller?: string;
  aggressorWallet?: string;
  source: 'HYPERLIQUID';
}

export interface WalletHistoryAnalysis {
  address: string;
  coin: string;
  referenceVolumeUsd: number;
  totalFillsAnalyzed: number;
  similarVolumeCount: number;
  maxHistoricalFillUsd: number;
  avgFillUsd: number;
  hasPriorSimilarVolume: boolean;
  verdict: 'NEW_WHALE_ENTRY' | 'REPEAT_WHALE' | 'ROUTINE_FLOW';
  verdictReason: string;
  openPosition?: {
    coin: string;
    side: 'LONG' | 'SHORT';
    sizeUsd: number;
    entryPrice: number;
    unrealizedPnl: number;
    leverage?: number;
  };
  recentLargeFills: Array<{
    coin: string;
    side: string;
    price: number;
    size: number;
    volumeUsd: number;
    closedPnl: number;
    time: number;
    hash: string;
  }>;
}

const HL_INFO_URL = 'https://api.hyperliquid.xyz/info';

function normalizeCoin(symbol: string): string {
  return symbol
    .toUpperCase()
    .replace(/[-_/]?(USDT|USDC|USD1|FDUSD|BUSD|USD|PERP|SWAP)$/g, '')
    .replace(/[-_/]?(USDT|USDC|USD|PERP|SWAP)$/g, '')
    .trim();
}

export class WhaleTracerService {
  private static instance: WhaleTracerService;

  public static getInstance(): WhaleTracerService {
    if (!WhaleTracerService.instance) {
      WhaleTracerService.instance = new WhaleTracerService();
    }
    return WhaleTracerService.instance;
  }

  public async getWhaleTrades(symbol: string, minVolumeUsd = 10_000): Promise<{
    coin: string;
    trades: WhaleTradeItem[];
    note?: string;
  }> {
    const baseCoin = normalizeCoin(symbol).replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '');
    const candidates = baseCoin.startsWith('K') ? [baseCoin] : [baseCoin, `k${baseCoin}`];
    let coin = baseCoin;
    try {
      let raw: any[] = [];
      let lastStatus = 200;
      for (const candidate of candidates) {
        const res = await fetch(HL_INFO_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'recentTrades', coin: candidate }),
          signal: AbortSignal.timeout(6000),
        });
        lastStatus = res.status;
        if (!res.ok) continue;
        const parsed: any = await res.json();
        if (Array.isArray(parsed) && parsed.length > 0) {
          raw = parsed;
          coin = candidate;
          break;
        }
      }

      if (raw.length === 0 && lastStatus !== 200) {
        return { coin, trades: [], note: `On-chain feed returned HTTP ${lastStatus} for ${coin}` };
      }

      if (raw.length === 0) {
        return {
          coin,
          trades: [],
          note: `${coin} is not listed on Hyperliquid on-chain perps (CEX trades do not expose private user wallets).`,
        };
      }

      const trades: WhaleTradeItem[] = [];
      for (const item of raw) {
        const price = parseFloat(item.px || '0');
        const size = parseFloat(item.sz || '0');
        const volumeUsd = price * size;
        if (!Number.isFinite(volumeUsd) || volumeUsd < minVolumeUsd) continue;

        const side: 'BUY' | 'SELL' = item.side === 'B' ? 'BUY' : 'SELL';
        const users: string[] = Array.isArray(item.users) ? item.users : [];
        const buyer = users[0];
        const seller = users[1];
        const aggressorWallet = side === 'BUY' ? buyer : seller;

        trades.push({
          hash: item.hash || `${item.tid || item.time}`,
          coin,
          side,
          price,
          size,
          volumeUsd: +volumeUsd.toFixed(2),
          time: Number(item.time) || Date.now(),
          buyer,
          seller,
          aggressorWallet,
          source: 'HYPERLIQUID',
        });
      }

      trades.sort((a, b) => b.volumeUsd - a.volumeUsd);
      return {
        coin,
        trades: trades.slice(0, 40),
        note:
          trades.length === 0
            ? `No recent on-chain trades above $${minVolumeUsd.toLocaleString()} for ${coin}. Try lowering the min volume threshold.`
            : undefined,
      };
    } catch (err: any) {
      return { coin, trades: [], note: `Could not reach on-chain whale feed: ${err?.message || 'timeout'}` };
    }
  }

  public async traceWallet(
    address: string,
    coinRaw: string,
    referenceVolumeUsd = 10_000,
  ): Promise<WalletHistoryAnalysis> {
    const coin = normalizeCoin(coinRaw);
    const [fillsRes, stateRes] = await Promise.allSettled([
      fetch(HL_INFO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'userFills', user: address }),
        signal: AbortSignal.timeout(7000),
      }).then((r) => (r.ok ? r.json() : [])),
      fetch(HL_INFO_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'clearinghouseState', user: address }),
        signal: AbortSignal.timeout(7000),
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    const rawFills: any[] = fillsRes.status === 'fulfilled' && Array.isArray(fillsRes.value) ? fillsRes.value : [];
    const state: any = stateRes.status === 'fulfilled' ? stateRes.value : null;

    const threshold = Math.max(1_000, referenceVolumeUsd * 0.7);
    let similarVolumeCount = 0;
    let maxHistoricalFillUsd = 0;
    let totalVol = 0;

    const largeFills: WalletHistoryAnalysis['recentLargeFills'] = [];

    for (const f of rawFills) {
      const px = parseFloat(f.px || '0');
      const sz = parseFloat(f.sz || '0');
      const vol = px * sz;
      if (!Number.isFinite(vol) || vol <= 0) continue;
      totalVol += vol;
      if (vol > maxHistoricalFillUsd) maxHistoricalFillUsd = vol;
      if (vol >= threshold) {
        similarVolumeCount++;
        largeFills.push({
          coin: f.coin || coin,
          side: f.dir || (f.side === 'B' ? 'Buy' : 'Sell'),
          price: px,
          size: sz,
          volumeUsd: +vol.toFixed(2),
          closedPnl: parseFloat(f.closedPnl || '0'),
          time: Number(f.time) || 0,
          hash: f.hash || '',
        });
      }
    }

    const avgFillUsd = rawFills.length > 0 ? +(totalVol / rawFills.length).toFixed(2) : 0;

    let openPosition: WalletHistoryAnalysis['openPosition'];
    const assetPositions: any[] = Array.isArray(state?.assetPositions) ? state.assetPositions : [];
    for (const ap of assetPositions) {
      const pos = ap?.position;
      if (!pos) continue;
      if (String(pos.coin || '').toUpperCase() === coin) {
        const szi = parseFloat(pos.szi || '0');
        if (szi !== 0) {
          const posVal = Math.abs(parseFloat(pos.positionValue || '0'));
          openPosition = {
            coin,
            side: szi > 0 ? 'LONG' : 'SHORT',
            sizeUsd: +posVal.toFixed(2),
            entryPrice: parseFloat(pos.entryPx || '0'),
            unrealizedPnl: +parseFloat(pos.unrealizedPnl || '0').toFixed(2),
            leverage: pos.leverage?.value ? Number(pos.leverage.value) : undefined,
          };
        }
      }
    }

    const hasPriorSimilarVolume = similarVolumeCount >= 2;
    let verdict: WalletHistoryAnalysis['verdict'];
    let verdictReason: string;

    if (!hasPriorSimilarVolume && referenceVolumeUsd >= avgFillUsd * 1.8) {
      verdict = 'NEW_WHALE_ENTRY';
      verdictReason = `Unusual size for this wallet (avg fill $${Math.round(avgFillUsd).toLocaleString()}). High likelihood of a deliberate new entry.`;
    } else if (openPosition && openPosition.sizeUsd >= referenceVolumeUsd * 0.8) {
      verdict = 'REPEAT_WHALE';
      verdictReason = `Experienced whale (${similarVolumeCount} fills >= $${Math.round(threshold).toLocaleString()}) currently holding a $${Math.round(openPosition.sizeUsd).toLocaleString()} ${openPosition.side} position.`;
    } else if (rawFills.length > 500 && avgFillUsd < referenceVolumeUsd * 0.4) {
      verdict = 'ROUTINE_FLOW';
      verdictReason = `High-frequency wallet (${rawFills.length} fills, avg $${Math.round(avgFillUsd).toLocaleString()}). Likely market-maker or bot flow.`;
    } else {
      verdict = hasPriorSimilarVolume ? 'REPEAT_WHALE' : 'NEW_WHALE_ENTRY';
      verdictReason = hasPriorSimilarVolume
        ? `Wallet has ${similarVolumeCount} prior fills of similar/larger size (max $${Math.round(maxHistoricalFillUsd).toLocaleString()}).`
        : `First large fill of this size observed in wallet history (max $${Math.round(maxHistoricalFillUsd).toLocaleString()}).`;
    }

    return {
      address,
      coin,
      referenceVolumeUsd,
      totalFillsAnalyzed: rawFills.length,
      similarVolumeCount,
      maxHistoricalFillUsd: +maxHistoricalFillUsd.toFixed(2),
      avgFillUsd,
      hasPriorSimilarVolume,
      verdict,
      verdictReason,
      openPosition,
      recentLargeFills: largeFills.slice(0, 15),
    };
  }
}
