import { EventEmitter } from 'events';
import { ExchangeManager } from './ExchangeManager';
import { PriceCache } from './PriceCache';
import { SYMBOLS, PROFIT_THRESHOLD } from './config';
import { ArbitrageSignal } from './types';

export class ArbitrageCore extends EventEmitter {
  private priceCache: PriceCache;
  private exchangeManager: ExchangeManager;
  private lastSignals: Map<string, ArbitrageSignal> = new Map();
  private minSignalInterval = 10000; // Минимум 10 секунд между сигналами по одной паре

  constructor() {
    super();
    this.priceCache = new PriceCache();
    this.exchangeManager = new ExchangeManager();
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.exchangeManager.on('ticker', ({ exchange, symbol, bid, ask }) => {
      this.priceCache.update(symbol, exchange, bid, ask);
      this.checkArbitrage(symbol);
    });

    this.exchangeManager.on('error', ({ exchange, error }) => {
      console.error(`Exchange error ${exchange}:`, error);
      this.emit('error', { exchange, error });
    });
  }

  async start(): Promise<void> {
    console.log('🚀 Starting Arbitrage Core...');
    await this.exchangeManager.connectAll(SYMBOLS);

    // Периодическая очистка кэша
    setInterval(() => {
      this.priceCache.cleanup();
    }, 30000);
  }

  private checkArbitrage(symbol: string): void {
    const prices = this.priceCache.getAll(symbol);
    if (prices.size < 2) return;

    let bestBuy = { exchange: '', price: Infinity };
    let bestSell = { exchange: '', price: -Infinity };

    // Находим лучшую цену покупки и продажи
    for (const [exchange, data] of prices) {
      if (data.ask < bestBuy.price) {
        bestBuy = { exchange, price: data.ask };
      }
      if (data.bid > bestSell.price) {
        bestSell = { exchange, price: data.bid };
      }
    }

    // Если это одна и та же биржа - пропускаем
    if (bestBuy.exchange === bestSell.exchange) return;

    // Рассчитываем прибыль
    const profit = ((bestSell.price - bestBuy.price) / bestBuy.price) * 100;

    if (profit > PROFIT_THRESHOLD) {
      this.emitSignal({
        symbol,
        buyEx: bestBuy.exchange,
        sellEx: bestSell.exchange,
        profit: Number(profit.toFixed(3)),
        buyPrice: bestBuy.price,
        sellPrice: bestSell.price,
        confidence: this.calculateConfidence(prices)
      });
    }
  }

  private calculateConfidence(prices: Map<string, any>): number {
    // Расчет уверенности на основе количества источников
    const baseConfidence = Math.min(prices.size / 5, 1) * 100;

    // Дополнительно можно добавить анализ объема, волатильности и т.д.
    return baseConfidence;
  }

  private emitSignal(signal: ArbitrageSignal): void {
    const key = `${signal.symbol}-${signal.buyEx}-${signal.sellEx}`;
    const lastSignal = this.lastSignals.get(key);

    // Проверяем, не было ли недавно сигнала по этой паре
    if (lastSignal) {
      const timeSinceLastSignal = Date.now() - (lastSignal as any).timestamp;
      if (timeSinceLastSignal < this.minSignalInterval) {
        return; // Слишком часто
      }
    }

    // Добавляем временную метку
    const signalWithTimestamp = {
      ...signal,
      timestamp: Date.now(),
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    this.lastSignals.set(key, signalWithTimestamp as any);
    this.emit('signal', signalWithTimestamp);
  }

  stop(): void {
    this.exchangeManager.disconnect();
    this.removeAllListeners();
  }
}