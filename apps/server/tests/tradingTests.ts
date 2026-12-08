import { DatabaseService } from '../src/db/database.js';
import { MarketStateService } from '../src/services/market-data/MarketStateService.js';
import { CryptoService } from '../src/services/security/CryptoService.js';
import { PaperTradingClient } from '../src/services/trading/PaperTradingClient.js';
import { TradingService } from '../src/services/trading/TradingService.js';
import { TradingRiskService } from '../src/services/trading/TradingRiskService.js';
import { EntitlementService } from '../src/services/billing/EntitlementService.js';
import { ExchangeAccount } from '../src/models/ExchangeAccount.js';
import { MarketTicker } from '../src/types/index.js';
import { TestResult } from './domainTests.js';
import {
  bitgetSignature,
  bybitSignature,
  gateSignature,
  hmacSha256Base64,
  hmacSha256Hex,
  hmacSha512Hex,
  kucoinPassphrase,
  kucoinSignature,
  okxSignature,
  sha512Hex,
} from '../src/services/trading/signing.js';
import { toDashSymbol, toOkxSymbol, toUnderscoreSymbol } from '../src/services/trading/symbols.js';
import { Signature, recoverAddress } from 'ethers';
import {
  agentAddressFromPrivateKey,
  floatToWire,
  formatHyperliquidPrice,
  hyperliquidActionHash,
  hyperliquidL1Digest,
  signHyperliquidL1Action,
} from '../src/services/trading/hyperliquidSigning.js';
import { HyperliquidTradingClient } from '../src/services/trading/HyperliquidTradingClient.js';

const RUN_ID = Date.now().toString(36);

function tickerFor(symbol: string, lastPrice: number): MarketTicker {
  return {
    symbol,
    baseAsset: symbol,
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'SPOT',
    category: 'CRYPTO',
    lastPrice,
    percentageChange: 1,
    changesByTimeframe: {},
    volumeUsd: 10_000_000,
    volume24h: 1000,
    high24h: lastPrice * 1.02,
    low24h: lastPrice * 0.98,
    timestamp: Date.now(),
    isLive: true,
  };
}

//  run trading tests
export async function runTradingTests(): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const db = DatabaseService.getInstance();
  await db.initialize();
  const marketState = MarketStateService.getInstance();
  const crypto = CryptoService.getInstance();
  const trading = TradingService.getInstance();
  const entitlements = EntitlementService.getInstance();

  // ── TEST 1: CryptoService round-trip, format, tamper detection, masking ──
  try {
    const secret = 'sk_live_ABCdef1234567890XYZ';
    const encrypted = crypto.encrypt(secret);
    const roundTrip = crypto.decrypt(encrypted) === secret;
    const hasVersionPrefix = encrypted.startsWith('v1:');
    const isNotPlaintext = encrypted !== secret;

    let tamperDetected = false;
    try {
      crypto.decrypt(`${encrypted.slice(0, -6)}AAAAAA`);
    } catch {
      tamperDetected = true;
    }

    const masked = crypto.mask(secret);
    const maskedHides = masked.includes('••••') && !masked.includes(secret);

    const passed = roundTrip && hasVersionPrefix && isNotPlaintext && tamperDetected && maskedHides;
    results.push({
      title: 'AES-256-GCM secret round-trip, tamper detection and masking',
      category: 'TRADING_CRYPTO',
      passed,
      message: passed
        ? 'PASSED: ciphertext is versioned, non-plaintext, round-trips correctly, rejects tampering and masks secrets for display.'
        : `FAILED: roundTrip=${roundTrip} prefix=${hasVersionPrefix} notPlaintext=${isNotPlaintext} tamper=${tamperDetected} masked=${maskedHides}`,
      details: { masked },
    });
  } catch (err: any) {
    results.push({ title: 'AES-256-GCM secret round-trip, tamper detection and masking', category: 'TRADING_CRYPTO', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 2: Paper MARKET fill applies simulated slippage ──
  try {
    const symbol = `TSTTRD${RUN_ID}M`;
    const lastPrice = 100000;
    await marketState.updateTicker(tickerFor(symbol, lastPrice));

    const client = new PaperTradingClient('BINANCE');
    const buy = await client.placeOrder({ symbol, marketType: 'SPOT', side: 'BUY', type: 'MARKET', quantity: 2, timeInForce: 'GTC' });
    const sell = await client.placeOrder({ symbol, marketType: 'SPOT', side: 'SELL', type: 'MARKET', quantity: 1, timeInForce: 'GTC' });

    const buyOk = buy.status === 'FILLED' && buy.filledQuantity === 2
      && buy.avgFillPrice !== undefined && buy.avgFillPrice > lastPrice;
    const sellOk = sell.status === 'FILLED' && sell.filledQuantity === 1
      && sell.avgFillPrice !== undefined && sell.avgFillPrice < lastPrice;

    const passed = buyOk && sellOk;
    results.push({
      title: 'Paper MARKET orders fill with side-aware slippage',
      category: 'TRADING_PAPER',
      passed,
      message: passed
        ? 'PASSED: BUY fills above and SELL fills below the last price (5 bps simulated slippage).'
        : `FAILED: buy=${JSON.stringify(buy)} sell=${JSON.stringify(sell)}`,
      details: { buy, sell },
    });
  } catch (err: any) {
    results.push({ title: 'Paper MARKET orders fill with side-aware slippage', category: 'TRADING_PAPER', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 3: Paper LIMIT orders fill only when they cross the market ──
  try {
    const symbol = `TSTTRD${RUN_ID}L`;
    const lastPrice = 50000;
    await marketState.updateTicker(tickerFor(symbol, lastPrice));
    const client = new PaperTradingClient('BINANCE');

    const crossing = await client.placeOrder({ symbol, marketType: 'SPOT', side: 'BUY', type: 'LIMIT', quantity: 1, price: lastPrice + 100, timeInForce: 'GTC' });
    const resting = await client.placeOrder({ symbol, marketType: 'SPOT', side: 'BUY', type: 'LIMIT', quantity: 1, price: lastPrice * 0.5, timeInForce: 'GTC' });

    const crossingOk = crossing.status === 'FILLED' && crossing.avgFillPrice === lastPrice;
    const restingOk = resting.status === 'NEW' && resting.filledQuantity === 0;

    const passed = crossingOk && restingOk;
    results.push({
      title: 'Paper LIMIT orders fill when crossing and rest otherwise',
      category: 'TRADING_PAPER',
      passed,
      message: passed
        ? 'PASSED: crossing BUY fills at the better market price; a below-market limit rests as NEW.'
        : `FAILED: crossing=${JSON.stringify(crossing)} resting=${JSON.stringify(resting)}`,
      details: { crossing, resting },
    });
  } catch (err: any) {
    results.push({ title: 'Paper LIMIT orders fill when crossing and rest otherwise', category: 'TRADING_PAPER', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 4: Paper order without a market price is rejected ──
  try {
    const client = new PaperTradingClient('BINANCE');
    const res = await client.placeOrder({ symbol: `NOPRICE${RUN_ID}`, marketType: 'SPOT', side: 'BUY', type: 'MARKET', quantity: 1, timeInForce: 'GTC' });
    const passed = res.status === 'REJECTED' && res.error === 'NO_MARKET_PRICE' && res.filledQuantity === 0;
    results.push({
      title: 'Paper orders without a market price are rejected safely',
      category: 'TRADING_PAPER',
      passed,
      message: passed
        ? 'PASSED: missing market data yields REJECTED / NO_MARKET_PRICE with no fill.'
        : `FAILED: ${JSON.stringify(res)}`,
      details: res,
    });
  } catch (err: any) {
    results.push({ title: 'Paper orders without a market price are rejected safely', category: 'TRADING_PAPER', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 5: End-to-end account + order lifecycle via TradingService ──
  try {
    const user = await db.createUser({
      email: `trading_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Trading Test User',
    });

    const apiKey = `KEY_${RUN_ID}`;
    const apiSecret = `SECRET_${RUN_ID}`;

    const account = await trading.createAccount(user.id, {
      exchange: 'BINANCE',
      mode: 'PAPER',
      label: 'Test account',
      apiKey,
      apiSecret,
    });

    // Public view must never expose credentials
    const publicKeys = Object.keys(account);
    const leaksSecrets = publicKeys.some((k) => /secret|apikey|passphrase/i.test(k));

    // Stored row must be ciphertext, not plaintext
    const stored = await ExchangeAccount.findByPk(account.id);
    const storedIsEncrypted = !!stored
      && stored.apiKeyEnc.startsWith('v1:')
      && stored.apiKeyEnc !== apiKey
      && stored.apiSecretEnc !== apiSecret;

    // Paper MARKET order persists and fills
    const symbol = `TSTTRD${RUN_ID}E`;
    await marketState.updateTicker(tickerFor(symbol, 2000));
    const marketOrder = await trading.placeOrder(user.id, {
      accountId: account.id,
      symbol,
      marketType: 'SPOT',
      side: 'BUY',
      type: 'MARKET',
      quantity: 3,
    });

    // Resting LIMIT order can be cancelled
    const limitOrder = await trading.placeOrder(user.id, {
      accountId: account.id,
      symbol,
      marketType: 'SPOT',
      side: 'BUY',
      type: 'LIMIT',
      quantity: 1,
      price: 100,
    });
    const cancelled = await trading.cancelOrder(user.id, limitOrder.id);

    // Order history is scoped to the user
    const history = await trading.listOrders(user.id, { accountId: account.id });
    const historyHasBoth = history.some((o) => o.id === marketOrder.id) && history.some((o) => o.id === limitOrder.id);

    // Cross-user isolation: another user cannot see or cancel this order
    const otherUser = await db.createUser({
      email: `trading_other_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Other User',
    });
    const otherHistory = await trading.listOrders(otherUser.id);
    const isolated = otherHistory.every((o) => o.userId === otherUser.id);

    await trading.deleteAccount(user.id, account.id);

    const passed = !leaksSecrets
      && storedIsEncrypted
      && marketOrder.status === 'FILLED'
      && marketOrder.filledQuantity === 3
      && limitOrder.status === 'NEW'
      && cancelled.status === 'CANCELLED'
      && historyHasBoth
      && isolated;

    results.push({
      title: 'TradingService account + order lifecycle (encrypted at rest, user-isolated)',
      category: 'TRADING_SERVICE',
      passed,
      message: passed
        ? 'PASSED: credentials encrypted at rest and never returned; MARKET fills, LIMIT rests, cancel works, history is user-scoped.'
        : `FAILED: leaks=${leaksSecrets} encrypted=${storedIsEncrypted} market=${marketOrder.status} limit=${limitOrder.status} cancel=${cancelled.status} history=${historyHasBoth} isolated=${isolated}`,
      details: {
        leaksSecrets,
        storedIsEncrypted,
        marketStatus: marketOrder.status,
        limitStatus: limitOrder.status,
        cancelStatus: cancelled.status,
        historyHasBoth,
        isolated,
      },
    });
  } catch (err: any) {
    results.push({ title: 'TradingService account + order lifecycle (encrypted at rest, user-isolated)', category: 'TRADING_SERVICE', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 6: Plan entitlements gate trading mode and exchange access ──
  try {
    const user = await db.createUser({
      email: `trading_ent_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Entitlement Test User',
    });

    // FREE plan: paper trading on the allowed exchange is permitted
    const paperAllowed = await entitlements.canTrade(user.id, 'BINANCE', 'PAPER', 'ORDER');
    // FREE plan: live trading requires a paid plan
    const liveBlocked = await entitlements.canTrade(user.id, 'BINANCE', 'LIVE', 'ORDER');
    // FREE plan: only BINANCE is allowed
    const otherExchangeBlocked = await entitlements.canTrade(user.id, 'BYBIT', 'PAPER', 'ORDER');

    const passed = paperAllowed.allowed === true
      && liveBlocked.allowed === false && liveBlocked.code === 'FEATURE_NOT_AVAILABLE'
      && otherExchangeBlocked.allowed === false && otherExchangeBlocked.code === 'EXCHANGE_NOT_ALLOWED';

    results.push({
      title: 'Plan entitlements gate trading mode and exchange access',
      category: 'TRADING_ENTITLEMENTS',
      passed,
      message: passed
        ? 'PASSED: FREE allows BINANCE paper trading, blocks LIVE and non-included exchanges.'
        : `FAILED: paper=${JSON.stringify(paperAllowed)} live=${JSON.stringify(liveBlocked)} exchange=${JSON.stringify(otherExchangeBlocked)}`,
      details: { paperAllowed, liveBlocked, otherExchangeBlocked },
    });
  } catch (err: any) {
    results.push({ title: 'Plan entitlements gate trading mode and exchange access', category: 'TRADING_ENTITLEMENTS', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 7: HMAC-SHA256 matches the standard test vector ──
  try {
    const digest = hmacSha256Hex('key', 'The quick brown fox jumps over the lazy dog');
    const expected = 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8';
    const passed = digest === expected;
    results.push({
      title: 'HMAC-SHA256 produces the standard test vector',
      category: 'TRADING_SIGNING',
      passed,
      message: passed ? 'PASSED: digest matches the published HMAC-SHA256 vector.' : `FAILED: got ${digest}`,
      details: { digest },
    });
  } catch (err: any) {
    results.push({ title: 'HMAC-SHA256 produces the standard test vector', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 8: Bybit V5 signature assembly (timestamp+key+recvWindow+payload) ──
  try {
    const secret = 'bybit_secret';
    const timestamp = 1700000000000;
    const apiKey = 'bybit_key';
    const recvWindow = 5000;
    const payload = '{"category":"spot","symbol":"BTCUSDT"}';
    const actual = bybitSignature(secret, timestamp, apiKey, recvWindow, payload);
    const expected = hmacSha256Hex(secret, `${timestamp}${apiKey}${recvWindow}${payload}`);
    const passed = actual === expected && /^[0-9a-f]{64}$/.test(actual);
    results.push({
      title: 'Bybit signature concatenates timestamp + apiKey + recvWindow + payload',
      category: 'TRADING_SIGNING',
      passed,
      message: passed ? 'PASSED: Bybit-style hex HMAC over the documented concatenation.' : `FAILED: got ${actual}`,
      details: { actual },
    });
  } catch (err: any) {
    results.push({ title: 'Bybit signature concatenates timestamp + apiKey + recvWindow + payload', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 9: OKX V5 signature assembly (isoTimestamp + METHOD + path + body) ──
  try {
    const secret = 'okx_secret';
    const timestamp = '2024-01-01T00:00:00.000Z';
    const path = '/api/v5/account/balance';
    const actual = okxSignature(secret, timestamp, 'GET', path, '');
    const expected = hmacSha256Base64(secret, `${timestamp}GET${path}`);
    const differsOnBody = actual !== hmacSha256Base64(secret, `${timestamp}GET${path}{}`);
    const passed = actual === expected && actual.length > 0 && differsOnBody;
    results.push({
      title: 'OKX signature uses base64 HMAC over isoTimestamp + METHOD + path + body',
      category: 'TRADING_SIGNING',
      passed,
      message: passed ? 'PASSED: base64 HMAC includes timestamp, method, path and body.' : `FAILED: got ${actual}`,
      details: { actual },
    });
  } catch (err: any) {
    results.push({ title: 'OKX signature uses base64 HMAC over isoTimestamp + METHOD + path + body', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 10: OKX instrument-id normalization ──
  try {
    const cases: Array<[string, string]> = [
      [toOkxSymbol('BTCUSDT', 'SPOT'), 'BTC-USDT'],
      [toOkxSymbol('BTCUSDT', 'FUTURES'), 'BTC-USDT-SWAP'],
      [toOkxSymbol('ETHUSDC', 'SPOT'), 'ETH-USDC'],
      [toOkxSymbol('BTC-USDT', 'SPOT'), 'BTC-USDT'],
      [toOkxSymbol('BTC-USDT', 'FUTURES'), 'BTC-USDT-SWAP'],
    ];
    const passed = cases.every(([actual, expected]) => actual === expected);
    results.push({
      title: 'OKX symbol normalization (BTCUSDT → BTC-USDT[-SWAP])',
      category: 'TRADING_SIGNING',
      passed,
      message: passed
        ? 'PASSED: spot and perpetual instrument ids are derived correctly and pre-formatted ids pass through.'
        : `FAILED: ${cases.map(([a, b]) => `${a}≠${b}`).join(', ')}`,
      details: { cases },
    });
  } catch (err: any) {
    results.push({ title: 'OKX symbol normalization (BTCUSDT → BTC-USDT[-SWAP])', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 11: Gate.io V4 signature (SHA512 body hash + HMAC-SHA512) ──
  try {
    const secret = 'gate_secret';
    const timestamp = '1700000000';
    const method = 'POST';
    const path = '/api/v4/spot/orders';
    const query = '';
    const body = '{"currency_pair":"BTC_USDT","side":"buy"}';
    const actual = gateSignature(secret, method, path, query, body, timestamp);
    const signString = `${method}\n${path}\n${query}\n${sha512Hex(body)}\n${timestamp}`;
    const expected = hmacSha512Hex(secret, signString);
    const passed = actual === expected && actual.length === 128; // hex sha512 output
    results.push({
      title: 'Gate.io signature uses SHA512 body hash within an HMAC-SHA512 payload',
      category: 'TRADING_SIGNING',
      passed,
      message: passed ? 'PASSED: 128-char hex HMAC-SHA512 over the documented sign string.' : `FAILED: got ${actual}`,
      details: { actual },
    });
  } catch (err: any) {
    results.push({ title: 'Gate.io signature uses SHA512 body hash within an HMAC-SHA512 payload', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 12: KuCoin signature + encrypted passphrase (API key version 2) ──
  try {
    const secret = 'kucoin_secret';
    const timestamp = '1700000000000';
    const path = '/api/v1/orders';
    const body = '{"symbol":"BTC-USDT","side":"buy"}';
    const signature = kucoinSignature(secret, timestamp, 'POST', path, body);
    const expectedSign = hmacSha256Base64(secret, `${timestamp}POST${path}${body}`);
    const passphrase = kucoinPassphrase(secret, 'my-passphrase');
    const expectedPass = hmacSha256Base64(secret, 'my-passphrase');
    const passed = signature === expectedSign && passphrase === expectedPass && passphrase !== 'my-passphrase';
    results.push({
      title: 'KuCoin signature + passphrase encryption (key version 2)',
      category: 'TRADING_SIGNING',
      passed,
      message: passed
        ? 'PASSED: base64 HMAC over timestamp+method+path+body and the passphrase is encrypted, not sent raw.'
        : `FAILED: signMatch=${signature === expectedSign} passMatch=${passphrase === expectedPass}`,
      details: { signature },
    });
  } catch (err: any) {
    results.push({ title: 'KuCoin signature + passphrase encryption (key version 2)', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 13: Bitget V2 signature (base64 HMAC-SHA256) ──
  try {
    const secret = 'bitget_secret';
    const timestamp = '1700000000000';
    const path = '/api/v2/spot/trade/place-order';
    const body = '{"symbol":"BTCUSDT","side":"buy"}';
    const actual = bitgetSignature(secret, timestamp, 'POST', path, body);
    const expected = hmacSha256Base64(secret, `${timestamp}POST${path}${body}`);
    const passed = actual === expected && actual.length > 0;
    results.push({
      title: 'Bitget signature uses base64 HMAC over timestamp + METHOD + path + body',
      category: 'TRADING_SIGNING',
      passed,
      message: passed ? 'PASSED: base64 HMAC includes timestamp, method, path and body.' : `FAILED: got ${actual}`,
      details: { actual },
    });
  } catch (err: any) {
    results.push({ title: 'Bitget signature uses base64 HMAC over timestamp + METHOD + path + body', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 14: KuCoin/Gate symbol normalization ──
  try {
    const cases: Array<[string, string]> = [
      [toDashSymbol('BTCUSDT'), 'BTC-USDT'],
      [toDashSymbol('ETHUSDC'), 'ETH-USDC'],
      [toDashSymbol('BTC-USDT'), 'BTC-USDT'],
      [toUnderscoreSymbol('BTCUSDT'), 'BTC_USDT'],
      [toUnderscoreSymbol('ETHUSDC'), 'ETH_USDC'],
      [toUnderscoreSymbol('BTC_USDT'), 'BTC_USDT'],
    ];
    const passed = cases.every(([actual, expected]) => actual === expected);
    results.push({
      title: 'KuCoin (dash) and Gate.io (underscore) symbol normalization',
      category: 'TRADING_SIGNING',
      passed,
      message: passed
        ? 'PASSED: dashed and underscored pairs are derived correctly with pre-formatted symbols passing through.'
        : `FAILED: ${cases.map(([a, b]) => `${a}≠${b}`).join(', ')}`,
      details: { cases },
    });
  } catch (err: any) {
    results.push({ title: 'KuCoin (dash) and Gate.io (underscore) symbol normalization', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 15: Global kill-switch halts all order placement ──
  try {
    const user = await db.createUser({
      email: `trading_halt_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Kill Switch User',
    });
    const symbol = `TSTTRD${RUN_ID}K`;
    await marketState.updateTicker(tickerFor(symbol, 1000));
    const account = await trading.createAccount(user.id, {
      exchange: 'BINANCE',
      mode: 'PAPER',
      label: 'Kill switch',
      apiKey: `K_${RUN_ID}`,
      apiSecret: `S_${RUN_ID}`,
    });

    const original = process.env.TRADING_KILL_SWITCH;
    let haltedCode: string | undefined;
    let riskBlockedCode: string | undefined;
    try {
      process.env.TRADING_KILL_SWITCH = 'true';
      try {
        await trading.placeOrder(user.id, {
          accountId: account.id,
          symbol,
          marketType: 'SPOT',
          side: 'BUY',
          type: 'MARKET',
          quantity: 1,
        });
      } catch (err: any) {
        haltedCode = err?.code;
      }
      const blocked = await entitlements.canPlaceNotional(user.id, 500);
      riskBlockedCode = blocked.allowed ? undefined : blocked.code;
    } finally {
      if (original === undefined) delete process.env.TRADING_KILL_SWITCH;
      else process.env.TRADING_KILL_SWITCH = original;
    }

    const restored = TradingRiskService.getInstance().isHalted() === (original === 'true');
    const passed = haltedCode === 'TRADING_HALTED' && riskBlockedCode === 'TRADING_HALTED' && restored;

    results.push({
      title: 'Global kill-switch halts all order placement',
      category: 'TRADING_SAFETY',
      passed,
      message: passed
        ? 'PASSED: while halted, placeOrder throws TRADING_HALTED and risk checks reject; the flag restores cleanly.'
        : `FAILED: halted=${haltedCode} risk=${riskBlockedCode} restored=${restored}`,
      details: { haltedCode, riskBlockedCode, restored },
    });
  } catch (err: any) {
    results.push({ title: 'Global kill-switch halts all order placement', category: 'TRADING_SAFETY', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 16: Per-order notional limit follows the plan ──
  try {
    const user = await db.createUser({
      email: `trading_notional_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Notional Limit User',
    });
    const within = await entitlements.canPlaceNotional(user.id, 500);
    const over = await entitlements.canPlaceNotional(user.id, 100000);
    const passed =
      within.allowed === true &&
      over.allowed === false &&
      over.code === 'PLAN_LIMIT_REACHED' &&
      over.limit === 1000; // FREE per-order cap

    results.push({
      title: 'Per-order notional limit is enforced from the plan',
      category: 'TRADING_SAFETY',
      passed,
      message: passed
        ? 'PASSED: FREE accepts $500 and rejects $100,000 against the $1,000 per-order cap.'
        : `FAILED: within=${JSON.stringify(within)} over=${JSON.stringify(over)}`,
      details: { within, over },
    });
  } catch (err: any) {
    results.push({ title: 'Per-order notional limit is enforced from the plan', category: 'TRADING_SAFETY', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 17: Per-account kill-switch blocks orders while disabled ──
  try {
    const user = await db.createUser({
      email: `trading_account_toggle_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Account Toggle User',
    });
    const symbol = `TSTTRD${RUN_ID}T`;
    await marketState.updateTicker(tickerFor(symbol, 1500));
    const account = await trading.createAccount(user.id, {
      exchange: 'BINANCE',
      mode: 'PAPER',
      label: 'Toggle test',
      apiKey: `K2_${RUN_ID}`,
      apiSecret: `S2_${RUN_ID}`,
    });

    const disabled = await trading.setAccountStatus(user.id, account.id, 'DISABLED');
    let blockedCode: string | undefined;
    try {
      await trading.placeOrder(user.id, {
        accountId: account.id,
        symbol,
        marketType: 'SPOT',
        side: 'BUY',
        type: 'MARKET',
        quantity: 1,
      });
    } catch (err: any) {
      blockedCode = err?.code;
    }
    const reenabled = await trading.setAccountStatus(user.id, account.id, 'ACTIVE');
    const noLeak = disabled
      ? !Object.keys(disabled).some((k) => /secret|apikey|passphrase/i.test(k))
      : false;

    const passed =
      disabled?.status === 'DISABLED' &&
      blockedCode === 'ACCOUNT_DISABLED' &&
      reenabled?.status === 'ACTIVE' &&
      noLeak;

    results.push({
      title: 'Per-account disable halts trading and can be re-enabled',
      category: 'TRADING_SAFETY',
      passed,
      message: passed
        ? 'PASSED: a DISABLED account rejects orders with ACCOUNT_DISABLED and re-enabling restores ACTIVE.'
        : `FAILED: disabled=${disabled?.status} blocked=${blockedCode} reenabled=${reenabled?.status} noLeak=${noLeak}`,
      details: { disabled: disabled?.status, blockedCode, reenabled: reenabled?.status, noLeak },
    });
  } catch (err: any) {
    results.push({ title: 'Per-account disable halts trading and can be re-enabled', category: 'TRADING_SAFETY', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 18: Order status reconciliation is a safe no-op off the live path ──
  try {
    const user = await db.createUser({
      email: `trading_refresh_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Refresh User',
    });
    const symbol = `TSTTRD${RUN_ID}R`;
    await marketState.updateTicker(tickerFor(symbol, 1000));
    const account = await trading.createAccount(user.id, {
      exchange: 'BINANCE',
      mode: 'PAPER',
      label: 'Refresh test',
      apiKey: `K3_${RUN_ID}`,
      apiSecret: `S3_${RUN_ID}`,
    });

    // A filled paper order is terminal — refresh must not change it (and must not call the exchange)
    const filled = await trading.placeOrder(user.id, {
      accountId: account.id,
      symbol,
      marketType: 'SPOT',
      side: 'BUY',
      type: 'MARKET',
      quantity: 1,
    });
    const refreshedFilled = await trading.refreshOrder(user.id, filled.id);

    // A resting paper order has no exchange order id — refresh returns it unchanged
    const resting = await trading.placeOrder(user.id, {
      accountId: account.id,
      symbol,
      marketType: 'SPOT',
      side: 'BUY',
      type: 'LIMIT',
      quantity: 1,
      price: 100,
    });
    const refreshedResting = await trading.refreshOrder(user.id, resting.id);

    // Unknown / unowned orders return null
    const missing = await trading.refreshOrder(user.id, 'order_does_not_exist');

    // The background sweep only reconciles LIVE orders (paper is excluded)
    const swept = await trading.refreshOpenOrders();

    const passed =
      refreshedFilled?.status === filled.status &&
      refreshedResting?.status === 'NEW' &&
      missing === null &&
      swept === 0;

    results.push({
      title: 'Order status reconciliation no-ops safely for paper/terminal orders',
      category: 'TRADING_RECONCILE',
      passed,
      message: passed
        ? 'PASSED: filled and resting paper orders are returned unchanged, unknown ids yield null, and the live sweep skips paper.'
        : `FAILED: filled=${refreshedFilled?.status} resting=${refreshedResting?.status} missing=${missing} swept=${swept}`,
      details: { filled: refreshedFilled?.status, resting: refreshedResting?.status, missing, swept },
    });
  } catch (err: any) {
    results.push({ title: 'Order status reconciliation no-ops safely for paper/terminal orders', category: 'TRADING_RECONCILE', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 19: Credential validation is a safe no-op for paper accounts ──
  try {
    const user = await db.createUser({
      email: `trading_validate_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Validate User',
    });
    const account = await trading.createAccount(user.id, {
      exchange: 'BINANCE',
      mode: 'PAPER',
      label: 'Validate test',
      apiKey: `K4_${RUN_ID}`,
      apiSecret: `S4_${RUN_ID}`,
    });

    // Paper accounts need no credentials, so validation succeeds without any network call
    const paperResult = await trading.validateAccount(user.id, account.id);

    // Unknown / unowned accounts surface ACCOUNT_NOT_FOUND
    let missingCode: string | undefined;
    try {
      await trading.validateAccount(user.id, 'account_does_not_exist');
    } catch (err: any) {
      missingCode = err?.code;
    }

    // Balance requests carry an explicit market type (SPOT/FUTURES)
    const spot = await trading.getBalances(user.id, account.id, 'SPOT');
    const futures = await trading.getBalances(user.id, account.id, 'FUTURES');

    const passed =
      paperResult.ok === true &&
      missingCode === 'ACCOUNT_NOT_FOUND' &&
      Array.isArray(spot) &&
      Array.isArray(futures);

    results.push({
      title: 'Credential validation and market-aware balances behave safely',
      category: 'TRADING_CREDENTIALS',
      passed,
      message: passed
        ? 'PASSED: paper validation succeeds offline, unknown accounts raise ACCOUNT_NOT_FOUND, and SPOT/FUTURES balance calls are accepted.'
        : `FAILED: ok=${paperResult.ok} missing=${missingCode} spot=${Array.isArray(spot)} futures=${Array.isArray(futures)}`,
      details: { ok: paperResult.ok, missingCode, spotIsArray: Array.isArray(spot), futuresIsArray: Array.isArray(futures) },
    });
  } catch (err: any) {
    results.push({ title: 'Credential validation and market-aware balances behave safely', category: 'TRADING_CREDENTIALS', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 20: Hyperliquid EIP-712 L1 action signing ──
  try {
    const privateKey = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d';
    const action = {
      type: 'order',
      orders: [{ a: 3, b: true, p: '100', s: '1', r: false, t: { limit: { tif: 'Gtc' } } }],
      grouping: 'na',
    };
    const nonce = 1700000000000;

    const hashA = hyperliquidActionHash(action, nonce, null);
    const hashB = hyperliquidActionHash(action, nonce, null);
    const hashOtherNonce = hyperliquidActionHash(action, nonce + 1, null);
    const hashWithVault = hyperliquidActionHash(action, nonce, '0x0000000000000000000000000000000000000001');
    // msgpack is key-order sensitive, so reordering keys changes the hash
    const reordered = { orders: action.orders, type: 'order', grouping: 'na' };
    const hashReordered = hyperliquidActionHash(reordered, nonce, null);

    const signature = signHyperliquidL1Action(privateKey, action, nonce, true, null);
    const digest = hyperliquidL1Digest(action, nonce, true, null);
    const sigHex = Signature.from({ r: signature.r, s: signature.s, v: signature.v }).serialized;
    const recovered = recoverAddress(digest, sigHex);

    const deterministic = hashA === hashB;
    const nonceSensitive = hashA !== hashOtherNonce;
    const vaultSensitive = hashA !== hashWithVault;
    const orderSensitive = hashA !== hashReordered;
    const hashOk = /^0x[0-9a-f]{64}$/.test(hashA);
    const rOk = /^0x[0-9a-f]{64}$/.test(signature.r);
    const sOk = /^0x[0-9a-f]{64}$/.test(signature.s);
    const vOk = signature.v === 27 || signature.v === 28;
    const recoveryOk = recovered.toLowerCase() === agentAddressFromPrivateKey(privateKey).toLowerCase();

    const passed = deterministic && nonceSensitive && vaultSensitive && orderSensitive && hashOk && rOk && sOk && vOk && recoveryOk;
    results.push({
      title: 'Hyperliquid EIP-712 L1 signing (msgpack action hash + phantom agent recovery)',
      category: 'TRADING_SIGNING',
      passed,
      message: passed
        ? 'PASSED: action hash is deterministic and nonce/vault/order-sensitive; the signature recovers to the agent address with r/s/v in the expected format.'
        : `FAILED: deterministic=${deterministic} nonce=${nonceSensitive} vault=${vaultSensitive} order=${orderSensitive} hash=${hashOk} r=${rOk} s=${sOk} v=${vOk} recover=${recoveryOk}`,
      details: { hashA, recovered },
    });
  } catch (err: any) {
    results.push({ title: 'Hyperliquid EIP-712 L1 signing (msgpack action hash + phantom agent recovery)', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 21: Hyperliquid price/size wire formatting ──
  try {
    const priceCases: Array<[number, string]> = [
      [12345.678, '12346'], // 5 significant figures
      [100, '100'],
      [1.5, '1.5'],
      [50000.123456789, '50000'],
      [0.0012345, '0.001235'], // max 6 decimals
    ];
    const priceOk = priceCases.every(([input, expected]) => formatHyperliquidPrice(input) === expected);
    const wireOk = floatToWire(0.1) === '0.1' && floatToWire(3) === '3' && floatToWire(1.25) === '1.25';

    const passed = priceOk && wireOk;
    results.push({
      title: 'Hyperliquid price and size wire formatting (5 sig figs, 6 decimals)',
      category: 'TRADING_SIGNING',
      passed,
      message: passed
        ? 'PASSED: prices respect the 5-significant-figure / 6-decimal rule and floats normalize without trailing zeros.'
        : `FAILED: prices=${priceCases.map(([i, e]) => `${i}→${formatHyperliquidPrice(i)}(want ${e})`).join(', ')} wire=${wireOk}`,
      details: { priceOk, wireOk },
    });
  } catch (err: any) {
    results.push({ title: 'Hyperliquid price and size wire formatting (5 sig figs, 6 decimals)', category: 'TRADING_SIGNING', passed: false, message: `THREW: ${err?.message}` });
  }

  // ── TEST 22: Hyperliquid credential validation and client wiring ──
  try {
    const privateKey = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d';
    const address = agentAddressFromPrivateKey(privateKey);

    // Main wallet key matches wallet address directly -> ok without network
    const client = new HyperliquidTradingClient(address, privateKey);
    const selfOk = await client.validateCredentials();

    // Invalid private key must be rejected before any network call
    const badClient = new HyperliquidTradingClient(address, 'not-a-valid-key');
    const bad = await badClient.validateCredentials();

    // LIVE Hyperliquid account works end-to-end through TradingService
    const user = await db.createUser({
      email: `trading_hyperliquid_${RUN_ID}@example.com`,
      passwordHash: 'hash',
      passwordSalt: 'salt',
      name: 'Hyperliquid User',
    });
    const account = await trading.createAccount(user.id, {
      exchange: 'HYPERLIQUID',
      mode: 'LIVE',
      label: 'Hyperliquid test',
      apiKey: address,
      apiSecret: privateKey,
    });
    const validated = await trading.validateAccount(user.id, account.id);
    await trading.deleteAccount(user.id, account.id);

    const passed =
      selfOk.ok === true &&
      bad.ok === false &&
      /Invalid API wallet private key/.test(bad.error || '') &&
      validated.ok === true;

    results.push({
      title: 'Hyperliquid credential validation (agent authorization, offline-safe)',
      category: 'TRADING_CREDENTIALS',
      passed,
      message: passed
        ? 'PASSED: a matching wallet key validates, an invalid private key is rejected, and LIVE Hyperliquid accounts wire through TradingService.'
        : `FAILED: self=${JSON.stringify(selfOk)} bad=${JSON.stringify(bad)} validated=${JSON.stringify(validated)}`,
      details: { selfOk, bad, validatedOk: validated.ok },
    });
  } catch (err: any) {
    results.push({ title: 'Hyperliquid credential validation (agent authorization, offline-safe)', category: 'TRADING_CREDENTIALS', passed: false, message: `THREW: ${err?.message}` });
  }

  return results;
}
