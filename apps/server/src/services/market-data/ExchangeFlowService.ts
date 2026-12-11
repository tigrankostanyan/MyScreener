import { MarketStateService } from './MarketStateService.js';

export type ExchangeFlowDirection = 'INFLOW' | 'OUTFLOW' | 'EXCHANGE_TRANSFER';
export type FlowVenueType = 'CEX' | 'DEX';

export interface WhaleExchangeFlow {
  id: string;
  txHash: string;
  chain: 'ETHEREUM';
  blockNumber: number;
  timestamp: number;
  asset: string;
  isStablecoin: boolean;
  amount: number;
  amountUsd: number;
  direction: ExchangeFlowDirection;
  venueType: FlowVenueType;
  fromAddress: string;
  toAddress: string;
  fromLabel?: string;
  toLabel?: string;
  exchangeName: string;
  explorerUrl: string;
}

export interface WhaleFlowsResponse {
  updatedAt: number;
  latestBlock: number;
  rpcSource: string;
  note?: string;
  summary: {
    totalInflowUsd: number;
    totalOutflowUsd: number;
    netFlowUsd: number;
    stablecoinInflowUsd: number;
    dexVolumeUsd: number;
    count: number;
  };
  flows: WhaleExchangeFlow[];
}

export interface KnownExchangeWallet {
  exchange: string;
  label: string;
  venueType: FlowVenueType;
}

export const KNOWN_EXCHANGE_WALLETS: Record<string, KnownExchangeWallet> = {
  '0x28c6c06298d514db089934071355e5743bf21d60': { exchange: 'BINANCE', label: 'Binance 14', venueType: 'CEX' },
  '0x21a31ee1afc51d94c2efccaa2092ad1028285549': { exchange: 'BINANCE', label: 'Binance 15', venueType: 'CEX' },
  '0xdfd5293d8e347dfe59e90efd55b2956a1343963d': { exchange: 'BINANCE', label: 'Binance 16', venueType: 'CEX' },
  '0x56eddb7aa87536c09ccc2793473599fd21a8b17f': { exchange: 'BINANCE', label: 'Binance 17', venueType: 'CEX' },
  '0x9696f59e4d72e237be84ffd425dcad154bf96976': { exchange: 'BINANCE', label: 'Binance 18', venueType: 'CEX' },
  '0xf977814e90da44bfa03b6295a0616a897441acec': { exchange: 'BINANCE', label: 'Binance 8', venueType: 'CEX' },
  '0xbe0eb53f46cd790cd13851d5eff43d12404d33e8': { exchange: 'BINANCE', label: 'Binance 7', venueType: 'CEX' },
  '0x3f5ce5fbfe3e9af3971dd833d26ba9b5c936f0be': { exchange: 'BINANCE', label: 'Binance Hot', venueType: 'CEX' },
  '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43': { exchange: 'COINBASE', label: 'Coinbase 10', venueType: 'CEX' },
  '0x71660c4005ba85c37ccec55d0c4493e66fe775d3': { exchange: 'COINBASE', label: 'Coinbase 1', venueType: 'CEX' },
  '0x503828976d22510aad0201ac7ec88293211d23da': { exchange: 'COINBASE', label: 'Coinbase 2', venueType: 'CEX' },
  '0xddfabcdc4d8ffc6d5beaf154f18b778f892a0740': { exchange: 'COINBASE', label: 'Coinbase 3', venueType: 'CEX' },
  '0xb5d85cbf7cb3ee0d56b3bb207d5fc4b82f43f511': { exchange: 'COINBASE', label: 'Coinbase 5', venueType: 'CEX' },
  '0xeb2629a2734e272bcc07bda959863f316f4bd4cf': { exchange: 'COINBASE', label: 'Coinbase 6', venueType: 'CEX' },
  '0x6cc5f688a315f3dc28a7781717a9a798a59fda7b': { exchange: 'OKX', label: 'OKX Hot', venueType: 'CEX' },
  '0x98ec059dc3adfbdd63429454aeb0c990fba4a128': { exchange: 'OKX', label: 'OKX 2', venueType: 'CEX' },
  '0x236f9f97e0e62388479bf9e5ba4889e46b0273c3': { exchange: 'OKX', label: 'OKX 3', venueType: 'CEX' },
  '0xa7efae728d2936e78bda97dc267687568dd593f3': { exchange: 'OKX', label: 'OKX 4', venueType: 'CEX' },
  '0xf89d7b9c864f589bbf53a82105107622b35eaa40': { exchange: 'BYBIT', label: 'Bybit Hot', venueType: 'CEX' },
  '0x1db92e2eebc8e0c075a02bea49a2935bcd2dfcf4': { exchange: 'BYBIT', label: 'Bybit Cold', venueType: 'CEX' },
  '0x2910543af39aba0cd09dbb2d50200b3e800a63d2': { exchange: 'KRAKEN', label: 'Kraken 4', venueType: 'CEX' },
  '0x267be1c1d684f78cb4f6a176c4911b741e4ffdc0': { exchange: 'KRAKEN', label: 'Kraken 1', venueType: 'CEX' },
  '0xae2d4617c862309a3d75a0ffb358c7a5009c673f': { exchange: 'KRAKEN', label: 'Kraken 10', venueType: 'CEX' },
  '0xda9dfa130df4de4673b89022ee50ff26f6ea73cf': { exchange: 'KRAKEN', label: 'Kraken 13', venueType: 'CEX' },
  '0x97b9d2102a9a65a26e1ee82d59e42d1b73b68689': { exchange: 'BITGET', label: 'Bitget 6', venueType: 'CEX' },
  '0x1ab4973a48dc892cd9971ece8e01dcc7688f8f23': { exchange: 'BITGET', label: 'Bitget 5', venueType: 'CEX' },
  '0x0d0707963952f2fba59dd06f2b425ace40b492fe': { exchange: 'GATE', label: 'Gate.io 1', venueType: 'CEX' },
  '0x1c4b70a3968436b9a0a9cf5205c787eb81bb558c': { exchange: 'GATE', label: 'Gate.io 2', venueType: 'CEX' },
  '0xd6216fc19db775df9774a6e33526131da7d19a2c': { exchange: 'KUCOIN', label: 'KuCoin 6', venueType: 'CEX' },
  '0xf16e9b0d03470827a95cdfd0cb8a8a3b46969b91': { exchange: 'KUCOIN', label: 'KuCoin 8', venueType: 'CEX' },
  '0x75e89d5979e4f6fba9f97c104c2f0afb3f1dcb88': { exchange: 'MEXC', label: 'MEXC 1', venueType: 'CEX' },
  '0x3cc936b795a188f0e246cbb2d74c5bd190aecf18': { exchange: 'MEXC', label: 'MEXC 2', venueType: 'CEX' },

  '0x2df1c51e09aecf9cacb7bc98cb1742757f163df7': { exchange: 'HYPERLIQUID', label: 'Hyperliquid Bridge', venueType: 'DEX' },
  '0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad': { exchange: 'UNISWAP', label: 'Uniswap Universal', venueType: 'DEX' },
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45': { exchange: 'UNISWAP', label: 'Uniswap V3 Router', venueType: 'DEX' },
  '0xef1c6e67703c7bd7107eed8303fbe6ec2554bf6b': { exchange: 'UNISWAP', label: 'Uniswap Router', venueType: 'DEX' },
  '0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640': { exchange: 'UNISWAP', label: 'Uniswap USDC/ETH Pool', venueType: 'DEX' },
  '0x11b815efb8f581194ae79006d24e0d814b7697f6': { exchange: 'UNISWAP', label: 'Uniswap ETH/USDT Pool', venueType: 'DEX' },
  '0x1111111254eeb25477b68fb85ed929f73a960582': { exchange: '1INCH', label: '1inch Router v5', venueType: 'DEX' },
  '0x111111125421ca6dc452d289314280a0f8842a65': { exchange: '1INCH', label: '1inch Router v6', venueType: 'DEX' },
  '0xbebc44782c7db0a1a60cb6fe97d0b483032ff1c7': { exchange: 'CURVE', label: 'Curve 3pool', venueType: 'DEX' },
  '0xd51a44d3fae010294c616388b506acda1bfaae46': { exchange: 'CURVE', label: 'Curve Tricrypto2', venueType: 'DEX' },
  '0x9008d19f58aabd9ed0d60971565aa8510560ab41': { exchange: 'COWSWAP', label: 'CoW Protocol', venueType: 'DEX' },
  '0xdef1c0ded9bec7f1a1670819833240f027b25eff': { exchange: '0X', label: '0x Exchange Proxy', venueType: 'DEX' },
  '0xd54f502e184b6b739d7d27a6410a67dc462d69c8': { exchange: 'DYDX', label: 'dYdX Bridge', venueType: 'DEX' },
};

interface TrackedToken {
  symbol: string;
  address: string;
  decimals: number;
  isStablecoin: boolean;
  fallbackUsd: number;
}

const TRACKED_ERC20_TOKENS: TrackedToken[] = [
  { symbol: 'USDT', address: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6, isStablecoin: true, fallbackUsd: 1 },
  { symbol: 'USDC', address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6, isStablecoin: true, fallbackUsd: 1 },
  { symbol: 'WBTC', address: '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599', decimals: 8, isStablecoin: false, fallbackUsd: 90_000 },
  { symbol: 'LINK', address: '0x514910771af9ca656af840dff83e8264ecf986ca', decimals: 18, isStablecoin: false, fallbackUsd: 18 },
  { symbol: 'UNI', address: '0x1f9840a85d5af5bf1d1762f925bdaddc4201f984', decimals: 18, isStablecoin: false, fallbackUsd: 9 },
  { symbol: 'AAVE', address: '0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9', decimals: 18, isStablecoin: false, fallbackUsd: 240 },
  { symbol: 'PEPE', address: '0x6982508145454ce325ddbe47a25d4ec3d2311933', decimals: 18, isStablecoin: false, fallbackUsd: 0.000012 },
  { symbol: 'SHIB', address: '0x95ad61b0a150d79219dcf64e1e6cc01f0b64c4ce', decimals: 18, isStablecoin: false, fallbackUsd: 0.000016 },
  { symbol: 'ENA', address: '0x57e114b691db790c35207b2e685d4a43181e6061', decimals: 18, isStablecoin: false, fallbackUsd: 0.5 },
  { symbol: 'ONDO', address: '0xfaba6f8e4a5e8ab82f62fe7c39859fa577269be3', decimals: 18, isStablecoin: false, fallbackUsd: 1.0 },
  { symbol: 'LDO', address: '0x5a98fcbea516cf06857215779fd812ca3bef1b32', decimals: 18, isStablecoin: false, fallbackUsd: 1.5 },
];

const TOKEN_BY_ADDR = new Map<string, TrackedToken>(
  TRACKED_ERC20_TOKENS.map((t) => [t.address.toLowerCase(), t]),
);

const ERC20_TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const PUBLIC_ETH_RPCS = [
  'https://ethereum-rpc.publicnode.com',
  'https://eth.drpc.org',
  'https://eth.llamarpc.com',
  'https://1rpc.io/eth',
  'https://rpc.ankr.com/eth',
];

export function classifyExchangeFlow(
  fromAddress: string,
  toAddress: string,
): {
  direction: ExchangeFlowDirection;
  venueType: FlowVenueType;
  fromLabel?: string;
  toLabel?: string;
  exchangeName: string;
} | null {
  const fromWallet = KNOWN_EXCHANGE_WALLETS[fromAddress.toLowerCase()];
  const toWallet = KNOWN_EXCHANGE_WALLETS[toAddress.toLowerCase()];
  if (!fromWallet && !toWallet) return null;

  if (fromWallet && toWallet) {
    return {
      direction: 'EXCHANGE_TRANSFER',
      venueType: toWallet.venueType === 'DEX' || fromWallet.venueType === 'DEX' ? 'DEX' : 'CEX',
      fromLabel: fromWallet.label,
      toLabel: toWallet.label,
      exchangeName: toWallet.exchange,
    };
  }
  if (toWallet) {
    return {
      direction: 'INFLOW',
      venueType: toWallet.venueType,
      toLabel: toWallet.label,
      exchangeName: toWallet.exchange,
    };
  }
  return {
    direction: 'OUTFLOW',
    venueType: fromWallet!.venueType,
    fromLabel: fromWallet!.label,
    exchangeName: fromWallet!.exchange,
  };
}

export function decodeUint256ToNumber(hexValue: string, decimals: number): number {
  if (!hexValue || hexValue === '0x') return 0;
  try {
    const raw = BigInt(hexValue);
    if (raw === 0n) return 0;
    const scale = 10n ** BigInt(Math.max(0, decimals - 4));
    const scaled = Number(raw / (scale > 0n ? scale : 1n));
    return scaled / 10 ** Math.min(decimals, 4);
  } catch {
    return 0;
  }
}

function topicToAddress(topic: string): string {
  if (!topic || topic.length < 42) return '';
  return `0x${topic.slice(-40).toLowerCase()}`;
}

export class ExchangeFlowService {
  private static instance: ExchangeFlowService;
  private cache: Map<string, WhaleExchangeFlow> = new Map();
  private lastFetchAt = 0;
  private latestBlock = 0;
  private activeRpc = PUBLIC_ETH_RPCS[0];
  private inFlight: Promise<void> | null = null;
  private lastErrorNote: string | undefined;

  public static getInstance(): ExchangeFlowService {
    if (!ExchangeFlowService.instance) {
      ExchangeFlowService.instance = new ExchangeFlowService();
    }
    return ExchangeFlowService.instance;
  }

  private async buildPriceMap(): Promise<Map<string, number>> {
    const map = new Map<string, number>([
      ['USDT', 1],
      ['USDC', 1],
    ]);
    try {
      const tickers = await MarketStateService.getInstance().getAllTickers();
      for (const t of tickers) {
        if (!t.lastPrice || t.lastPrice <= 0 || !Number.isFinite(t.lastPrice)) continue;
        const sym = t.symbol.toUpperCase();
        if (sym.endsWith('USDT')) {
          const base = sym.slice(0, -4);
          if (!map.has(base)) map.set(base, t.lastPrice);
        }
      }
      if (map.has('BTC') && !map.has('WBTC')) {
        map.set('WBTC', map.get('BTC')!);
      }
    } catch {
    }
    return map;
  }

  private getUsdPrice(priceMap: Map<string, number>, asset: string, fallbackUsd: number): number {
    return priceMap.get(asset) ?? fallbackUsd;
  }

  private async rpcCall<T>(method: string, params: unknown[]): Promise<{ result: T; rpc: string }> {
    let lastErr: Error | null = null;
    const orderedRpcs = [
      this.activeRpc,
      ...PUBLIC_ETH_RPCS.filter((u) => u !== this.activeRpc),
    ];
    for (const rpcUrl of orderedRpcs) {
      try {
        const res = await fetch(rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
          signal: AbortSignal.timeout(7000),
        });
        if (!res.ok) {
          lastErr = new Error(`HTTP ${res.status} from ${rpcUrl}`);
          continue;
        }
        const json: any = await res.json();
        if (json?.error) {
          lastErr = new Error(json.error.message || 'RPC error');
          continue;
        }
        if (json?.result !== undefined) {
          this.activeRpc = rpcUrl;
          return { result: json.result as T, rpc: rpcUrl };
        }
      } catch (err: any) {
        lastErr = err instanceof Error ? err : new Error(String(err));
      }
    }
    throw lastErr || new Error('All public Ethereum RPC endpoints failed');
  }

  private async fetchTokenLogs(fromBlock: number, toBlock: number, addresses: string[]): Promise<any[]> {
    const query = (start: number, end: number) =>
      this.rpcCall<any[]>('eth_getLogs', [
        {
          fromBlock: `0x${start.toString(16)}`,
          toBlock: `0x${end.toString(16)}`,
          address: addresses,
          topics: [ERC20_TRANSFER_TOPIC],
        },
      ]);

    try {
      const res = await query(fromBlock, toBlock);
      return Array.isArray(res.result) ? res.result : [];
    } catch {
      const smallerFrom = Math.max(fromBlock, toBlock - 3);
      try {
        const res = await query(smallerFrom, toBlock);
        return Array.isArray(res.result) ? res.result : [];
      } catch {
        return [];
      }
    }
  }

  private async refreshFromChain(): Promise<void> {
    try {
      const { result: blockHex } = await this.rpcCall<string>('eth_blockNumber', []);
      const latest = parseInt(blockHex, 16);
      if (!Number.isFinite(latest) || latest <= 0) return;

      const scanSpan = 8; // ~1.6 minutes of Ethereum mainnet blocks (stays within public RPC log limits)
      const fromBlock = Math.max(1, latest - scanSpan);
      const toHex = `0x${latest.toString(16)}`;
      const stableAddresses = TRACKED_ERC20_TOKENS.filter((t) => t.isStablecoin).map((t) => t.address);
      const otherAddresses = TRACKED_ERC20_TOKENS.filter((t) => !t.isStablecoin).map((t) => t.address);

      const now = Date.now();
      const [stableLogs, otherLogs, block0, block1, priceMap] = await Promise.all([
        this.fetchTokenLogs(fromBlock, latest, stableAddresses),
        this.fetchTokenLogs(fromBlock, latest, otherAddresses),
        this.rpcCall<any>('eth_getBlockByNumber', [toHex, true]).catch(() => null),
        latest > 1
          ? this.rpcCall<any>('eth_getBlockByNumber', [`0x${(latest - 1).toString(16)}`, true]).catch(() => null)
          : Promise.resolve(null),
        this.buildPriceMap(),
      ]);

      const allLogs = [...stableLogs, ...otherLogs];
      for (const log of allLogs) {
        const token = TOKEN_BY_ADDR.get(String(log.address || '').toLowerCase());
        if (!token || !Array.isArray(log.topics) || log.topics.length < 3) continue;

        const fromAddr = topicToAddress(log.topics[1]);
        const toAddr = topicToAddress(log.topics[2]);
        const classified = classifyExchangeFlow(fromAddr, toAddr);
        if (!classified) continue;

        const amount = decodeUint256ToNumber(log.data, token.decimals);
        if (!Number.isFinite(amount) || amount <= 0) continue;

        const price = this.getUsdPrice(priceMap, token.symbol, token.fallbackUsd);
        const amountUsd = amount * price;
        if (amountUsd < 25_000) continue;

        const blockNumber = parseInt(log.blockNumber || toHex, 16) || latest;
        const approxTs = now - Math.max(0, latest - blockNumber) * 12_000;
        const id = `${log.transactionHash}:${log.logIndex || '0'}`;

        this.cache.set(id, {
          id,
          txHash: log.transactionHash,
          chain: 'ETHEREUM',
          blockNumber,
          timestamp: approxTs,
          asset: token.symbol,
          isStablecoin: token.isStablecoin,
          amount: +amount.toFixed(4),
          amountUsd: Math.round(amountUsd),
          direction: classified.direction,
          venueType: classified.venueType,
          fromAddress: fromAddr,
          toAddress: toAddr,
          fromLabel: classified.fromLabel,
          toLabel: classified.toLabel,
          exchangeName: classified.exchangeName,
          explorerUrl: `https://etherscan.io/tx/${log.transactionHash}`,
        });
      }

      const ethPrice = this.getUsdPrice(priceMap, 'ETH', 2500);
      for (const blockRes of [block0, block1]) {
        if (!blockRes?.result?.transactions) continue;
        const blk = blockRes.result;
        const blkNum = parseInt(blk.number || toHex, 16) || latest;
        const blockTs = (parseInt(blk.timestamp || '0x0', 16) || Math.floor(now / 1000)) * 1000;

        for (const tx of blk.transactions) {
          if (!tx?.from || !tx?.to || !tx?.value || tx.value === '0x0') continue;
          const classified = classifyExchangeFlow(tx.from, tx.to);
          if (!classified) continue;

          const ethAmt = decodeUint256ToNumber(tx.value, 18);
          const amountUsd = ethAmt * ethPrice;
          if (!Number.isFinite(amountUsd) || amountUsd < 25_000) continue;

          const id = `${tx.hash}:eth`;
          this.cache.set(id, {
            id,
            txHash: tx.hash,
            chain: 'ETHEREUM',
            blockNumber: blkNum,
            timestamp: blockTs,
            asset: 'ETH',
            isStablecoin: false,
            amount: +ethAmt.toFixed(4),
            amountUsd: Math.round(amountUsd),
            direction: classified.direction,
            venueType: classified.venueType,
            fromAddress: tx.from.toLowerCase(),
            toAddress: tx.to.toLowerCase(),
            fromLabel: classified.fromLabel,
            toLabel: classified.toLabel,
            exchangeName: classified.exchangeName,
            explorerUrl: `https://etherscan.io/tx/${tx.hash}`,
          });
        }
      }

      if (this.cache.size > 200) {
        const sorted = Array.from(this.cache.values()).sort((a, b) => b.timestamp - a.timestamp);
        this.cache = new Map(sorted.slice(0, 200).map((f) => [f.id, f]));
      }

      this.latestBlock = latest;
      this.lastFetchAt = now;
      this.lastErrorNote = undefined;
    } catch (err: any) {
      this.lastErrorNote = `On-chain RPC unavailable: ${err?.message || 'timeout'}`;
    }
  }

  public async getExchangeFlows(options?: {
    minUsd?: number;
    direction?: ExchangeFlowDirection | 'ALL';
    venueType?: FlowVenueType | 'ALL';
    exchange?: string;
    asset?: string;
    forceRefresh?: boolean;
  }): Promise<WhaleFlowsResponse> {
    const now = Date.now();
    const shouldRefresh = options?.forceRefresh || now - this.lastFetchAt > 20_000 || this.cache.size === 0;
    if (shouldRefresh) {
      if (!this.inFlight) {
        this.inFlight = this.refreshFromChain().finally(() => {
          this.inFlight = null;
        });
      }
      await this.inFlight;
    }

    const minUsd = options?.minUsd ?? 50_000;
    const dir = options?.direction && options.direction !== 'ALL' ? options.direction : undefined;
    const venue = options?.venueType && options.venueType !== 'ALL' ? options.venueType : undefined;
    const exFilter = options?.exchange && options.exchange !== 'ALL' ? options.exchange.toUpperCase() : undefined;
    const assetFilter = options?.asset ? options.asset.toUpperCase().trim() : undefined;

    const filtered = Array.from(this.cache.values())
      .filter((f) => {
        if (f.amountUsd < minUsd) return false;
        if (dir && f.direction !== dir) return false;
        if (venue && f.venueType !== venue) return false;
        if (exFilter && f.exchangeName !== exFilter) return false;
        if (assetFilter && !f.asset.includes(assetFilter)) return false;
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp || b.amountUsd - a.amountUsd);

    let totalInflowUsd = 0;
    let totalOutflowUsd = 0;
    let stablecoinInflowUsd = 0;
    let dexVolumeUsd = 0;
    for (const f of filtered) {
      if (f.venueType === 'DEX') dexVolumeUsd += f.amountUsd;
      if (f.direction === 'INFLOW') {
        totalInflowUsd += f.amountUsd;
        if (f.isStablecoin) stablecoinInflowUsd += f.amountUsd;
      } else if (f.direction === 'OUTFLOW') {
        totalOutflowUsd += f.amountUsd;
      }
    }

    return {
      updatedAt: this.lastFetchAt || now,
      latestBlock: this.latestBlock,
      rpcSource: this.activeRpc,
      note: this.lastErrorNote,
      summary: {
        totalInflowUsd: Math.round(totalInflowUsd),
        totalOutflowUsd: Math.round(totalOutflowUsd),
        netFlowUsd: Math.round(totalInflowUsd - totalOutflowUsd),
        stablecoinInflowUsd: Math.round(stablecoinInflowUsd),
        dexVolumeUsd: Math.round(dexVolumeUsd),
        count: filtered.length,
      },
      flows: filtered.slice(0, 150),
    };
  }
}
