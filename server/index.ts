import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';
import { ArbitrageCore } from './ArbitrageCore.js';
import { TradeExecutor } from './TradeExecutor.js';
import { ApiKeys } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(process.cwd(), 'my.env');
if (fs.existsSync(envPath)) {
  console.log(`✅ Загружаем конфигурацию из: ${envPath}`);
  dotenv.config({ path: envPath });
} else {
  console.log('⚠️ my.env не найден, пробуем .env');
  dotenv.config();
}

const EXCHANGES_LIST = [
  'binance', 'bybit', 'okx', 'huobi', 'mexc', 
  'gateio', 'kucoin', 'kraken', 'bitget', 'coinbase'
];

function loadApiKeysFromEnv(): Record<string, ApiKeys> {
  const keys: Record<string, ApiKeys> = {};
  const mappings: Record<string, { key: string, secret: string, passphrase?: string }> = {
    binance: { key: 'BINANCE_API_KEY', secret: 'BINANCE_SECRET_KEY' },
    bybit: { key: 'BYBIT_API_KEY', secret: 'BYBIT_SECRET_KEY' },
    okx: { key: 'OKX_API_KEY', secret: 'OKX_SECRET_KEY', passphrase: 'OKX_PASSPHRASE' },
    huobi: { key: 'HUOBI_API_KEY', secret: 'HUOBI_SECRET_KEY' },
    mexc: { key: 'MEXC_API_KEY', secret: 'MEXC_SECRET_KEY' },
    gateio: { key: 'GATEIO_API_KEY', secret: 'GATEIO_SECRET_KEY' },
    kucoin: { key: 'KUCOIN_API_KEY', secret: 'KUCOIN_SECRET_KEY', passphrase: 'KUCOIN_PASSPHRASE' },
    kraken: { key: 'KRAKEN_API_KEY', secret: 'KRAKEN_SECRET_KEY' },
    bitget: { key: 'BITGET_API_KEY', secret: 'BITGET_SECRET_KEY', passphrase: 'BITGET_PASSPHRASE' },
    coinbase: { key: 'COINBASE_API_KEY', secret: 'COINBASE_SECRET_KEY', passphrase: 'COINBASE_PASSPHRASE' }
  };

  for (const [ex, envs] of Object.entries(mappings)) {
    if (process.env[envs.key] && process.env[envs.secret]) {
      keys[ex] = {
        key: process.env[envs.key]!,
        secret: process.env[envs.secret]!,
        passphrase: envs.passphrase ? process.env[envs.passphrase] : undefined
      };
    }
  }
  return keys;
}

const core = new ArbitrageCore();
const executor = new TradeExecutor(EXCHANGES_LIST);
let userApiKeys: Record<string, ApiKeys> = loadApiKeysFromEnv();
let isBotRunning = false;
let connectedClients = 0;
let signalHistory: any[] = [];

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, perMessageDeflate: false });

function broadcast(data: any) {
  const message = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

core.on('ticker', (data) => {
  broadcast({ type: 'TICKER', data });
});

core.on('signal', (signal) => {
  signalHistory.push(signal);
  if (signalHistory.length > 1000) signalHistory.shift();
  broadcast({ type: 'SIGNAL', data: signal });

  if (isBotRunning) {
    if (userApiKeys[signal.buyEx] && userApiKeys[signal.sellEx]) {
      executor.execute(signal, userApiKeys)
        .then(results => {
          broadcast({ type: 'TRADE_RESULT', data: { signal, results, timestamp: Date.now() } });
        })
        .catch(err => {
          broadcast({ type: 'TRADE_ERROR', data: { signal, error: err.message, timestamp: Date.now() } });
        });
    }
  }
});

core.on('error', ({ exchange, error }) => {
  broadcast({ type: 'EXCHANGE_ERROR', data: { exchange, error: error.message, timestamp: Date.now() } });
});

wss.on('connection', (ws: WebSocket) => {
  connectedClients++;
  if (signalHistory.length > 0) {
    ws.send(JSON.stringify({ type: 'HISTORY', data: signalHistory.slice(-50) }));
  }
  ws.send(JSON.stringify({
    type: 'STATUS',
    running: isBotRunning,
    exchanges: EXCHANGES_LIST.length,
    timestamp: Date.now()
  }));

  ws.on('message', async (message: string) => {
    try {
      const command = JSON.parse(message);
      switch (command.action) {
        case 'SAVE_KEY':
          userApiKeys[command.exchange] = { key: command.key, secret: command.secret, passphrase: command.passphrase };
          ws.send(JSON.stringify({ type: 'KEY_SAVED', exchange: command.exchange, success: true }));
          break;
        case 'START_BOT':
          isBotRunning = true;
          broadcast({ type: 'SYSTEM', message: '🚀 Robot started', timestamp: Date.now() });
          break;
        case 'STOP_BOT':
          isBotRunning = false;
          broadcast({ type: 'SYSTEM', message: '🛑 Robot stopped', timestamp: Date.now() });
          break;
        case 'GET_KEYS':
          const keyList = Object.keys(userApiKeys).map(ex => ({
            exchange: ex,
            hasKey: !!userApiKeys[ex].key,
            hasSecret: !!userApiKeys[ex].secret
          }));
          ws.send(JSON.stringify({ type: 'KEYS_LIST', data: keyList }));
          break;
        case 'DELETE_KEY':
          if (userApiKeys[command.exchange]) {
            delete userApiKeys[command.exchange];
            ws.send(JSON.stringify({ type: 'KEY_DELETED', exchange: command.exchange, success: true }));
          }
          break;
        case 'PING':
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          break;
      }
    } catch (e) {
      ws.send(JSON.stringify({ type: 'ERROR', message: 'Invalid command' }));
    }
  });

  ws.on('close', () => { connectedClients--; });
});

app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));
app.use('/src', express.static(path.join(__dirname, '../client/src')));

app.get('/api/stats', (req, res) => {
  res.json({
    clients: connectedClients,
    botRunning: isBotRunning,
    exchanges: EXCHANGES_LIST.length,
    signals24h: signalHistory.filter(s => Date.now() - s.timestamp < 86400000).length,
    uptime: process.uptime()
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  core.start();
});

process.on('SIGTERM', () => { core.stop(); server.close(() => process.exit(0)); });
process.on('SIGINT', () => { core.stop(); server.close(() => process.exit(0)); });
