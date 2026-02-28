export interface PriceData {
  bid: number;
  ask: number;
  timestamp: number;
}

export class PriceCache {
  private storage: Map<string, Map<string, PriceData>> = new Map();
  private maxAge: number;

  constructor(maxAge: number = 5000) {
    this.maxAge = maxAge;
  }

  update(symbol: string, exchange: string, bid: number, ask: number): void {
    if (!this.storage.has(symbol)) {
      this.storage.set(symbol, new Map());
    }

    const exchangeMap = this.storage.get(symbol)!;
    exchangeMap.set(exchange, {
      bid,
      ask,
      timestamp: Date.now()
    });
  }

  get(symbol: string, exchange: string): PriceData | null {
    const exchangeMap = this.storage.get(symbol);
    if (!exchangeMap) return null;

    const data = exchangeMap.get(exchange);
    if (!data) return null;

    if (Date.now() - data.timestamp > this.maxAge) {
      exchangeMap.delete(exchange);
      return null;
    }

    return data;
  }

  getAll(symbol: string): Map<string, PriceData> {
    return this.storage.get(symbol) || new Map();
  }

  cleanup(): void {
    const now = Date.now();
    for (const [symbol, exchanges] of this.storage) {
      for (const [exchange, data] of exchanges) {
        if (now - data.timestamp > this.maxAge) {
          exchanges.delete(exchange);
        }
      }
      if (exchanges.size === 0) {
        this.storage.delete(symbol);
      }
    }
  }
}