import ccxt from 'ccxt';
import { CircuitBreaker } from './CircuitBreaker';
import { ApiKeys } from './types';
import { EventEmitter } from 'events';

interface TradeResult {
  success: boolean;
  exchange: string;
  orderId?: string;
  error?: string;
  timestamp: number;
}

export class TradeExecutor extends EventEmitter {
  private breaker: CircuitBreaker;
  private exchanges: Map<string, any> = new Map();
  private maxRetries = 3;
  private retryDelay = 1000;

  constructor(exchangesList: string[]) {
    super();
    this.breaker = new CircuitBreaker(exchangesList);
  }

  async execute(signal: any, keys: Record<string, ApiKeys>): Promise<TradeResult[]> {
    const { buyEx, sellEx, symbol, amount } = signal;

    if (!this.breaker.canTrade(buyEx) || !this.breaker.canTrade(sellEx)) {
      this.emit('trade-skipped', {
        reason: 'circuit-breaker-open',
        exchanges: [buyEx, sellEx]
      });
      return [];
    }

    try {
      // Инициализация бирж с ключами
      const exBuy = await this.initializeExchange(buyEx, keys[buyEx]);
      const exSell = await this.initializeExchange(sellEx, keys[sellEx]);

      // Проверка баланса перед сделкой
      const [balanceBuy, balanceSell] = await Promise.all([
        this.checkBalance(exBuy, symbol.split('/')[0], amount, 'buy'),
        this.checkBalance(exSell, symbol.split('/')[1], amount, 'sell')
      ]);

      if (!balanceBuy.sufficient || !balanceSell.sufficient) {
        throw new Error(`Insufficient balance: ${balanceBuy.message} ${balanceSell.message}`);
      }

      // Исполнение сделок с retry логикой
      const results = await Promise.allSettled([
        this.executeWithRetry(exBuy, 'createMarketBuyOrder', [symbol, amount], buyEx),
        this.executeWithRetry(exSell, 'createMarketSellOrder', [symbol, amount], sellEx)
      ]);

      const tradeResults = results.map((result, index) => {
        const exchange = index === 0 ? buyEx : sellEx;

        if (result.status === 'fulfilled') {
          this.breaker.recordSuccess(exchange);
          this.emit('trade-success', { exchange, order: result.value });
          return {
            success: true,
            exchange,
            orderId: result.value.id,
            timestamp: Date.now()
          };
        } else {
          this.breaker.recordFailure(exchange, result.reason);
          this.emit('trade-error', { exchange, error: result.reason });
          return {
            success: false,
            exchange,
            error: result.reason.message,
            timestamp: Date.now()
          };
        }
      });

      return tradeResults;

    } catch (error) {
      this.breaker.recordFailure(buyEx, error);
      this.breaker.recordFailure(sellEx, error);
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

    // Проверка соединения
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
    } catch (error) {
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

  private async checkBalance(
    exchange: any, 
    currency: string, 
    amount: number, 
    side: 'buy' | 'sell'
  ): Promise<{ sufficient: boolean; message: string }> {
    try {
      const balance = await exchange.fetchBalance();

      if (side === 'buy') {
        const quoteCurrency = currency; // Для покупки нужна quote валюта (USDT)
        const required = amount * (await this.getPrice(exchange, currency));
        const available = balance[quoteCurrency]?.free || 0;

        return {
          sufficient: available >= required,
          message: `Need ${required} ${quoteCurrency}, have ${available}`
        };
      } else {
        // Для продажи нужна base валюта (BTC, ETH и т.д.)
        const required = amount;
        const available = balance[currency]?.free || 0;

        return {
          sufficient: available >= required,
          message: `Need ${required} ${currency}, have ${available}`
        };
      }
    } catch (error) {
      return { sufficient: false, message: `Balance check failed: ${error.message}` };
    }
  }

  private async getPrice(exchange: any, symbol: string): Promise<number> {
    const ticker = await exchange.fetchTicker(`${symbol}/USDT`);
    return ticker.last;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  clearCache(): void {
    this.exchanges.clear();
  }
}