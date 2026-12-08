import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OrderTicket } from './OrderTicket';
import type { ExchangeAccount, MarketTicker } from '@/types/index';

function makeAccount(overrides: Partial<ExchangeAccount> = {}): ExchangeAccount {
  return {
    id: 'acc_paper',
    userId: 'usr_1',
    exchange: 'BINANCE',
    mode: 'PAPER',
    status: 'ACTIVE',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

function makeTicker(lastPrice: number): MarketTicker {
  return {
    symbol: 'BTCUSDT',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    exchange: 'BINANCE',
    marketType: 'SPOT',
    category: 'CRYPTO',
    lastPrice,
    percentageChange: 1,
    changesByTimeframe: {},
    volumeUsd: 1_000_000,
    volume24h: 10,
    high24h: lastPrice * 1.01,
    low24h: lastPrice * 0.99,
    timestamp: Date.now(),
    isLive: true,
  };
}

function fillOrder(symbol = 'BTCUSDT', quantity = '1') {
  fireEvent.change(screen.getByPlaceholderText('BTCUSDT'), { target: { value: symbol } });
  fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: quantity } });
}

describe('OrderTicket', () => {
  it('submits paper orders directly without confirmation', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <OrderTicket accounts={[makeAccount()]} lastPrices={[]} isSubmitting={false} onSubmit={onSubmit} />,
    );

    fillOrder();
    fireEvent.click(screen.getByRole('button', { name: /Buy BTCUSDT/ }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      accountId: 'acc_paper',
      symbol: 'BTCUSDT',
      side: 'BUY',
      type: 'MARKET',
      quantity: 1,
    });
    expect(screen.queryByText('Confirm Live Order')).not.toBeInTheDocument();
  });

  it('requires confirmation before submitting a live order', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <OrderTicket
        accounts={[makeAccount({ id: 'acc_live', mode: 'LIVE' })]}
        lastPrices={[]}
        isSubmitting={false}
        onSubmit={onSubmit}
      />,
    );

    fillOrder();
    fireEvent.click(screen.getByRole('button', { name: /Buy BTCUSDT/ }));

    expect(await screen.findByText('Confirm Live Order')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Confirm & Place Order/ }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ accountId: 'acc_live', symbol: 'BTCUSDT' });
  });

  it('disables submission when the order exceeds the per-order notional limit', () => {
    const risk = {
      maxOrderNotionalUsd: 100,
      maxDailyNotionalUsd: 1000,
      dailyNotionalUsd: 0,
      tradingHalted: false,
    };
    render(
      <OrderTicket
        accounts={[makeAccount()]}
        lastPrices={[makeTicker(50000)]}
        isSubmitting={false}
        risk={risk}
        onSubmit={vi.fn()}
      />,
    );

    fillOrder('BTCUSDT', '1'); // 1 * 50,000 = 50,000 > 100 limit

    expect(screen.getByRole('button', { name: /Buy BTCUSDT/ })).toBeDisabled();
    expect(screen.getByText(/exceeds your per-order limit/)).toBeInTheDocument();
  });
});
