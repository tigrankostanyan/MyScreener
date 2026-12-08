import type { AssetCategory, BlacklistEntry, ExchangeId } from '@/types/index';

export interface BlacklistTarget {
  symbol: string;
  baseAsset?: string;
  exchange?: ExchangeId;
  category?: AssetCategory;
}

function stripQuoteSuffix(sym: string): string {
  return (
    sym
      .toUpperCase()
      .trim()
      .replace(
        /(-USDT-SWAP|-USD-SWAP|-SWAP|-PERP|_PERP|PERP|_USDT|-USDT|_USDC|-USDC|-USD|_USD|USDT|USDC|FDUSD|USD1)$/i,
        '',
      ) || sym.toUpperCase().trim()
  );
}

export function isSymbolBlacklisted(target: BlacklistTarget, blacklist: readonly BlacklistEntry[]): boolean {
  if (!blacklist || blacklist.length === 0) return false;

  const symUpper = target.symbol.toUpperCase().trim();
  const baseUpper = (target.baseAsset || stripQuoteSuffix(symUpper)).toUpperCase().trim();

  for (let i = 0; i < blacklist.length; i++) {
    const entry = blacklist[i];
    if (entry.exchange && target.exchange && entry.exchange !== target.exchange) continue;
    if (entry.category && target.category && entry.category !== target.category) continue;

    if (!entry.symbol) {
      return true;
    }

    const bSym = entry.symbol.toUpperCase().trim();
    if (bSym === symUpper || bSym === baseUpper) {
      return true;
    }
    if (stripQuoteSuffix(symUpper) === bSym) {
      return true;
    }
  }

  return false;
}
