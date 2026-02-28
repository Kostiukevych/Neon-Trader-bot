import { ExchangeConfig } from './types';

export const EXCHANGES: ExchangeConfig[] = [
  {
    name: 'binance',
    wsUrl: 'wss://stream.binance.com:9443/ws',
    requiresGzip: false,
    pingInterval: 180000,
    subscriptionMsg: (symbol: string) => ({
      method: 'SUBSCRIBE',
      params: [`${symbol.toLowerCase()}usdt@ticker`],
      id: 1
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.b),
      ask: parseFloat(data.a)
    })
  },
  {
    name: 'okx',
    wsUrl: 'wss://ws.okx.com:8443/ws/v5/public',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      op: 'subscribe',
      args: [{
        channel: 'tickers',
        instId: `${symbol.replace('/', '-')}`
      }]
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data[0].bidPx),
      ask: parseFloat(data.data[0].askPx)
    })
  },
  {
    name: 'bybit',
    wsUrl: 'wss://stream.bybit.com/v5/public/spot',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      op: 'subscribe',
      args: [`tickers.${symbol.replace('/', '')}`]
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data.bid1Price),
      ask: parseFloat(data.data.ask1Price)
    })
  },
  {
    name: 'huobi',
    wsUrl: 'wss://api.huobi.pro/ws',
    requiresGzip: true,
    pingInterval: 15000,
    pingMessage: { pong: '' },
    subscriptionMsg: (symbol: string) => ({
      sub: `market.${symbol.toLowerCase().replace('/', '')}usdt.ticker`,
      id: `id_${Date.now()}`
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.tick.bid[0]),
      ask: parseFloat(data.tick.ask[0])
    })
  },
  {
    name: 'mexc',
    wsUrl: 'wss://wbs.mexc.com/ws',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      method: 'SUBSCRIPTION',
      params: [`spot@public.limit.depth.v3.api@${symbol.replace('/', '')}`]
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data.bids[0][0]),
      ask: parseFloat(data.data.asks[0][0])
    })
  },
  {
    name: 'gateio',
    wsUrl: 'wss://api.gateio.ws/ws/v4/',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      channel: 'spot.tickers',
      event: 'subscribe',
      payload: [`${symbol.replace('/', '_')}`]
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.result.highest_bid),
      ask: parseFloat(data.result.lowest_ask)
    })
  },
  {
    name: 'kucoin',
    wsUrl: 'wss://ws-api.kucoin.com/endpoint',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      type: 'subscribe',
      topic: `/market/ticker:${symbol.replace('/', '-')}`
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data.bestBid),
      ask: parseFloat(data.data.bestAsk)
    })
  },
  {
    name: 'kraken',
    wsUrl: 'wss://ws.kraken.com/v2',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      method: 'subscribe',
      params: {
        channel: 'ticker',
        symbol: [symbol]
      }
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data[0].bid),
      ask: parseFloat(data.data[0].ask)
    })
  },
  {
    name: 'bitget',
    wsUrl: 'wss://ws.bitget.com/v2/ws/public',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      op: 'subscribe',
      args: [{
        instType: 'SPOT',
        channel: 'ticker',
        instId: `${symbol.replace('/', '')}`
      }]
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.data.bidPr),
      ask: parseFloat(data.data.askPr)
    })
  },
  {
    name: 'coinbase',
    wsUrl: 'wss://ws-feed.exchange.coinbase.com',
    requiresGzip: false,
    subscriptionMsg: (symbol: string) => ({
      type: 'subscribe',
      product_ids: [`${symbol.replace('/', '-')}`],
      channels: ['ticker']
    }),
    parseTicker: (data: any) => ({
      bid: parseFloat(data.best_bid),
      ask: parseFloat(data.best_ask)
    })
  }
];

export const SYMBOLS = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'BNB/USDT', 'XRP/USDT'];
export const PROFIT_THRESHOLD = 0.3; // Минимальная прибыль в %
export const MAX_POSITION_SIZE = 0.01; // Максимальный размер позиции в BTC
export const RECONNECT_DELAY = 5000; // Задержка перед переподключением