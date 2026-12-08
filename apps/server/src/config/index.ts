export type NodeEnv = 'development' | 'production' | 'test';

export interface AppConfig {
  env: NodeEnv;
  port: number;
  cache: {
    tickerTtlSeconds: number;
    orderBookTtlSeconds: number;
    tradeTtlSeconds: number;
  };
}

function readEnv(name: string): string | undefined {
  return process.env[name];
}

function readInt(name: string, fallback: number): number {
  const raw = readEnv(name);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config: AppConfig = {
  env: (readEnv('NODE_ENV') as NodeEnv) || 'development',
  port: readInt('PORT', 3002),
  cache: {
    tickerTtlSeconds: readInt('TICKER_TTL_SECONDS', 120),
    orderBookTtlSeconds: readInt('ORDERBOOK_TTL_SECONDS', 120),
    tradeTtlSeconds: readInt('TRADE_TTL_SECONDS', 60),
  },
};
