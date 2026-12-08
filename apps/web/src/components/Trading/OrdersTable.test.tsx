import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OrdersTable } from './OrdersTable';
import type { TradingOrder } from '@/types/index';

function makeOrder(overrides: Partial<TradingOrder> = {}): TradingOrder {
  return {
    id: 'ord_1',
    userId: 'usr_1',
    accountId: 'acc_1',
    exchange: 'BINANCE',
    marketType: 'SPOT',
    symbol: 'BTCUSDT',
    side: 'BUY',
    type: 'MARKET',
    timeInForce: 'GTC',
    quantity: 1,
    status: 'FILLED',
    mode: 'PAPER',
    filledQuantity: 1,
    avgFillPrice: 50000,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('OrdersTable', () => {
  it('renders an empty state when there are no orders', () => {
    render(<OrdersTable orders={[]} isSubmitting={false} onCancel={vi.fn()} onRefresh={vi.fn()} />);
    expect(screen.getByText('No orders yet')).toBeInTheDocument();
  });

  it('renders order rows with symbol and status', () => {
    render(
      <OrdersTable
        orders={[makeOrder(), makeOrder({ id: 'ord_2', symbol: 'ETHUSDT', status: 'NEW', filledQuantity: 0 })]}
        isSubmitting={false}
        onCancel={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );
    expect(screen.getByText('BTCUSDT')).toBeInTheDocument();
    expect(screen.getByText('ETHUSDT')).toBeInTheDocument();
    expect(screen.getByText('FILLED')).toBeInTheDocument();
    expect(screen.getByText('NEW')).toBeInTheDocument();
  });

  it('only offers cancel for open orders and calls onCancel with the order id', () => {
    const onCancel = vi.fn().mockResolvedValue(true);
    render(
      <OrdersTable
        orders={[
          makeOrder({ id: 'ord_filled', status: 'FILLED' }),
          makeOrder({ id: 'ord_open', status: 'NEW', symbol: 'SOLUSDT', filledQuantity: 0 }),
        ]}
        isSubmitting={false}
        onCancel={onCancel}
        onRefresh={vi.fn()}
      />,
    );

    const cancelButtons = screen.getAllByRole('button', { name: /cancel/i });
    expect(cancelButtons).toHaveLength(1);

    fireEvent.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith('ord_open');
  });

  it('triggers a refresh when the refresh button is clicked', () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    render(<OrdersTable orders={[makeOrder()]} isSubmitting={false} onCancel={vi.fn()} onRefresh={onRefresh} />);
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('offers a per-order refresh for open orders', () => {
    const onRefreshOrder = vi.fn().mockResolvedValue(true);
    render(
      <OrdersTable
        orders={[makeOrder({ id: 'ord_open', status: 'NEW', symbol: 'SOLUSDT', filledQuantity: 0 })]}
        isSubmitting={false}
        onCancel={vi.fn()}
        onRefresh={vi.fn()}
        onRefreshOrder={onRefreshOrder}
      />,
    );

    fireEvent.click(screen.getByTitle('Refresh status from exchange'));
    expect(onRefreshOrder).toHaveBeenCalledWith('ord_open');
  });
});
