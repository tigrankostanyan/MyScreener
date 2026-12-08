import { ExchangeId } from '../../types/index.js';
import { OrderExecutionResult, OrderStatus, TradingBalance, TradingMode } from '../../types/trading.js';
import { MarketStateService } from '../market-data/MarketStateService.js';
import { CancelCommand, OrderCommand, TradingClient, round } from './TradingClient.js';

const SLIPPAGE_BPS = 5;

export class PaperTradingClient implements TradingClient {
  public readonly mode: TradingMode = 'PAPER';
  private readonly marketState = MarketStateService.getInstance();

  constructor(public readonly exchange: ExchangeId) {}

  public async placeOrder(command: OrderCommand): Promise<OrderExecutionResult> {
    const ticker = await this.marketState.getTicker(this.exchange, command.marketType, command.symbol);
    const lastPrice = ticker?.lastPrice;

    if (!lastPrice || !Number.isFinite(lastPrice) || lastPrice <= 0) {
      return { status: 'REJECTED', filledQuantity: 0, error: 'NO_MARKET_PRICE' };
    }

    if (command.type === 'MARKET') {
      const slippage = SLIPPAGE_BPS / 10000;
      const fillPrice = command.side === 'BUY' ? lastPrice * (1 + slippage) : lastPrice * (1 - slippage);
      return {
        status: 'FILLED',
        filledQuantity: command.quantity,
        avgFillPrice: round(fillPrice),
      };
    }

    const limitPrice = command.price ?? 0;
    const crosses = command.side === 'BUY' ? limitPrice >= lastPrice : limitPrice <= lastPrice;
    if (crosses) {
      const fillPrice = command.side === 'BUY' ? Math.min(limitPrice, lastPrice) : Math.max(limitPrice, lastPrice);
      return {
        status: 'FILLED',
        filledQuantity: command.quantity,
        avgFillPrice: round(fillPrice),
      };
    }

    return { status: 'NEW', filledQuantity: 0 };
  }

  public async cancelOrder(_command: CancelCommand): Promise<{ status: OrderStatus }> {
    return { status: 'CANCELLED' };
  }

  public async getBalances(): Promise<TradingBalance[]> {
    return [];
  }
}
