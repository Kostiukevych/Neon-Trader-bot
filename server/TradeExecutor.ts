import ccxt from 'ccxt';
import { ApiKeys } from './types.js';
import { EventEmitter } from 'events';

interface TradeResult {
  success: boolean;
  exchange: string;
  orderId?: string;
  error?: string;
  timestamp: number;
}

export class TradeExecutor extends EventEmitter {
  private exchanges: Map<string, any> = new Map();
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor(private exchangesList: string[]) {
    super();
  }

  async execute(signal: any, keys: Record<string, ApiKeys>): Promise<TradeResult[]> {
    const { buyEx, sellEx, symbol, amount } = signal;

    try {
      const exBuy = await this.initializeExchange(buyEx, keys[buyEx]);
      const exSell = await this.initializeExchange(sellEx, keys[sellEx]);

      const results = await Promise.allSettled([
        this.executeWithRetry(exBuy, 'createMarketBuyOrder', [symbol, amount], buyEx),
        this.executeWithRetry(exSell, 'createMarketSellOrder', [symbol, amount], sellEx)
      ]);

      return results.map((result, index) => {
        const exchange = index === 0 ? buyEx : sellEx;

        if (result.status === 'fulfilled') {
          this.emit('trade-success', { exchange, order: result.value });
          return {
            success: true,
            exchange,
            orderId: result.value.id,
            timestamp: Date.now()
          };
        } else {
          this.emit('trade-error', { exchange, error: result.reason });
          return {
            success: false,
            exchange,
            error: result.reason.message,
            timestamp: Date.now()
          };
        }
      });

    } catch (error: any) {
      this.emit('trade-error', { error });
      throw error;
    }
  }

  private async initializeExchange(exchangeId: string, keys: ApiKeys): Promise<any> {
    const cacheKey = `${exchangeId}-${keys.key}`;

    if (this.exchanges.has(cacheKey)) {
      return this.exchanges.get(cacheKey);
    }

    const exchange = new (ccxt.pro as any)[exchangeId]({
      apiKey: keys.key,
      secret: keys.secret,
      password: keys.passphrase,
      enableRateLimit: true,
      timeout: 30000
    });

    await exchange.loadMarkets();
    this.exchanges.set(cacheKey, exchange);
    return exchange;
  }

  private async executeWithRetry(
    exchange: any, 
    method: string, 
    params: any[], 
    exchangeId: string,
    retryCount = 0
  ): Promise<any> {
    try {
      return await exchange[method](...params);
    } catch (error: any) {
      if (retryCount < this.maxRetries && this.isRetryableError(error)) {
        await this.delay(this.retryDelay * Math.pow(2, retryCount));
        return this.executeWithRetry(exchange, method, params, exchangeId, retryCount + 1);
      }
      throw error;
    }
  }

  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      'RequestTimeout',
      'RateLimitExceeded',
      'NetworkError',
      'ServerError'
    ];

    return retryableErrors.some(e => error.message?.includes(e));
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  clearCache(): void {
    this.exchanges.clear();
  }
}