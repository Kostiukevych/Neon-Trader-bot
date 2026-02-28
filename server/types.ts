export interface PriceData {
  bid: number;
  ask: number;
  timestamp: number;
}

export interface ArbitrageSignal {
  symbol: string;
  buyEx: string;
  sellEx: string;
  profit: number;
  buyPrice: number;
  sellPrice: number;
  volume24h?: number;
  confidence?: number;
  timestamp?: number;
  id?: string;
}

export interface ExchangeConfig {
  name: string;
  wsUrl: string;
  restUrl?: string;
  requiresGzip: boolean;
  pingInterval?: number;
  pingMessage?: any;
  subscriptionMsg: (symbol: string) => any;
  parseTicker: (data: any) => { bid: number; ask: number };
  requiresPassphrase?: boolean;
}

export interface ApiKeys {
  key: string;
  secret: string;
  passphrase?: string;
}