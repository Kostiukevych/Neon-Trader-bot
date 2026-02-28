import WebSocket from 'ws';
import zlib from 'zlib';
import { EventEmitter } from 'events';
import { EXCHANGES, RECONNECT_DELAY } from './config';
import { ExchangeConfig, PriceData } from './types';

export class ExchangeManager extends EventEmitter {
  private connections: Map<string, WebSocket> = new Map();
  private reconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private pingIntervals: Map<string, NodeJS.Timeout> = new Map();
  private subscriptions: Map<string, Set<string>> = new Map();

  constructor() {
    super();
    this.setupExitHandlers();
  }

  private setupExitHandlers(): void {
    process.on('SIGINT', () => this.cleanup());
    process.on('SIGTERM', () => this.cleanup());
  }

  async connectAll(symbols: string[]): Promise<void> {
    const connections = EXCHANGES.map(config => 
      this.connectExchange(config, symbols)
    );
    await Promise.allSettled(connections);
  }

  private async connectExchange(config: ExchangeConfig, symbols: string[]): Promise<void> {
    try {
      const ws = new WebSocket(config.wsUrl);

      ws.on('open', () => {
        console.log(`✅ Connected to ${config.name}`);
        this.subscribeToSymbols(ws, config, symbols);
        this.setupPingInterval(config);
      });

      ws.on('message', (data: WebSocket.Data) => 
        this.handleMessage(config, data)
      );

      ws.on('error', (error) => {
        console.error(`❌ Error on ${config.name}:`, error.message);
        this.emit('error', { exchange: config.name, error });
      });

      ws.on('close', () => {
        console.log(`🔌 Disconnected from ${config.name}`);
        this.cleanupExchange(config.name);
        this.scheduleReconnect(config, symbols);
      });

      this.connections.set(config.name, ws);

    } catch (error) {
      console.error(`Failed to connect to ${config.name}:`, error);
      this.scheduleReconnect(config, symbols);
    }
  }

  private handleMessage(config: ExchangeConfig, data: WebSocket.Data): void {
    if (config.requiresGzip) {
      zlib.gunzip(data as Buffer, (err, decompressed) => {
        if (err) return;
        this.processMessage(config, JSON.parse(decompressed.toString()));
      });
    } else {
      this.processMessage(config, JSON.parse(data.toString()));
    }
  }

  private processMessage(config: ExchangeConfig, message: any): void {
    // Обработка ping
    if (message.ping) {
      this.sendPong(config.name, message.ping);
      return;
    }

    // Обработка ticker данных
    try {
      const ticker = config.parseTicker(message);
      const symbol = this.extractSymbol(message, config.name);

      if (ticker.bid && ticker.ask && symbol) {
        this.emit('ticker', {
          exchange: config.name,
          symbol,
          bid: ticker.bid,
          ask: ticker.ask
        });
      }
    } catch (error) {
      // Не все сообщения - тикеры
    }
  }

  private extractSymbol(message: any, exchange: string): string | null {
    // Разные биржи хранят символ в разных местах
    if (exchange === 'binance' && message.s) {
      return `${message.s.replace('USDT', '/USDT')}`;
    }
    if (exchange === 'okx' && message.arg?.instId) {
      return message.arg.instId.replace('-', '/');
    }
    // Добавить логику для других бирж
    return null;
  }

  private subscribeToSymbols(ws: WebSocket, config: ExchangeConfig, symbols: string[]): void {
    symbols.forEach(symbol => {
      const subMsg = config.subscriptionMsg(symbol);
      ws.send(JSON.stringify(subMsg));

      if (!this.subscriptions.has(config.name)) {
        this.subscriptions.set(config.name, new Set());
      }
      this.subscriptions.get(config.name)!.add(symbol);
    });
  }

  private setupPingInterval(config: ExchangeConfig): void {
    if (config.pingInterval) {
      const interval = setInterval(() => {
        const ws = this.connections.get(config.name);
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(config.pingMessage || { ping: Date.now() }));
        }
      }, config.pingInterval);

      this.pingIntervals.set(config.name, interval);
    }
  }

  private sendPong(exchange: string, pingId: any): void {
    const ws = this.connections.get(exchange);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ pong: pingId }));
    }
  }

  private scheduleReconnect(config: ExchangeConfig, symbols: string[]): void {
    const timer = setTimeout(() => {
      console.log(`🔄 Reconnecting to ${config.name}...`);
      this.connectExchange(config, symbols);
    }, RECONNECT_DELAY);

    this.reconnectTimers.set(config.name, timer);
  }

  private cleanupExchange(exchange: string): void {
    // Очистка интервалов
    const pingInterval = this.pingIntervals.get(exchange);
    if (pingInterval) {
      clearInterval(pingInterval);
      this.pingIntervals.delete(exchange);
    }

    // Очистка таймеров переподключения
    const reconnectTimer = this.reconnectTimers.get(exchange);
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      this.reconnectTimers.delete(exchange);
    }

    // Удаление соединения
    this.connections.delete(exchange);
  }

  private cleanup(): void {
    console.log('🧹 Cleaning up connections...');

    // Закрыть все WebSocket соединения
    for (const [exchange, ws] of this.connections) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
      this.cleanupExchange(exchange);
    }

    process.exit(0);
  }

  disconnect(exchange?: string): void {
    if (exchange) {
      const ws = this.connections.get(exchange);
      if (ws) {
        ws.close();
        this.cleanupExchange(exchange);
      }
    } else {
      this.cleanup();
    }
  }
}