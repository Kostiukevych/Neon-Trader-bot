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

// Загружаем my.env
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

console.log(`\n📊 Будет подключено ${EXCHANGES_LIST.length} бирж:`);
console.log(EXCHANGES_LIST.map(ex => `  - ${ex}`).join('\n'));

function loadApiKeysFromEnv(): Record<string, ApiKeys> {
  const keys: Record<string, ApiKeys> = {};

  if (process.env.BINANCE_API_KEY && process.env.BINANCE_SECRET_KEY) {
    keys.binance = {
      key: process.env.BINANCE_API_KEY,
      secret: process.env.BINANCE_SECRET_KEY
    };
  }

  if (process.env.BYBIT_API_KEY && process.env.BYBIT_SECRET_KEY) {
    keys.bybit = {
      key: process.env.BYBIT_API_KEY,
      secret: process.env.BYBIT_SECRET_KEY
    };
  }

  if (process.env.OKX_API_KEY && process.env.OKX_SECRET_KEY) {
    keys.okx = {
      key: process.env.OKX_API_KEY,
      secret: process.env.OKX_SECRET_KEY,
      passphrase: process.env.OKX_PASSPHRASE
    };
  }

  if (process.env.HUOBI_API_KEY && process.env.HUOBI_SECRET_KEY) {
    keys.huobi = {
      key: process.env.HUOBI_API_KEY,
      secret: process.env.HUOBI_SECRET_KEY
    };
  }

  if (process.env.MEXC_API_KEY && process.env.MEXC_SECRET_KEY) {
    keys.mexc = {
      key: process.env.MEXC_API_KEY,
      secret: process.env.MEXC_SECRET_KEY
    };
  }

  if (process.env.GATEIO_API_KEY && process.env.GATEIO_SECRET_KEY) {
    keys.gateio = {
      key: process.env.GATEIO_API_KEY,
      secret: process.env.GATEIO_SECRET_KEY
    };
  }

  if (process.env.KUCOIN_API_KEY && process.env.KUCOIN_SECRET_KEY) {
    keys.kucoin = {
      key: process.env.KUCOIN_API_KEY,
      secret: process.env.KUCOIN_SECRET_KEY,
      passphrase: process.env.KUCOIN_PASSPHRASE
    };
  }

  if (process.env.KRAKEN_API_KEY && process.env.KRAKEN_SECRET_KEY) {
    keys.kraken = {
      key: process.env.KRAKEN_API_KEY,
      secret: process.env.KRAKEN_SECRET_KEY
    };
  }

  if (process.env.BITGET_API_KEY && process.env.BITGET_SECRET_KEY) {
    keys.bitget = {
      key: process.env.BITGET_API_KEY,
      secret: process.env.BITGET_SECRET_KEY,
      passphrase: process.env.BITGET_PASSPHRASE
    };
  }

  if (process.env.COINBASE_API_KEY && process.env.COINBASE_SECRET_KEY) {
    keys.coinbase = {
      key: process.env.COINBASE_API_KEY,
      secret: process.env.COINBASE_SECRET_KEY,
      passphrase: process.env.COINBASE_PASSPHRASE
    };
  }

  return keys;
}

const core = new ArbitrageCore();
const executor = new TradeExecutor(EXCHANGES_LIST);

let userApiKeys: Record<string, ApiKeys> = loadApiKeysFromEnv();
let isBotRunning = false;
let connectedClients = 0;
let signalHistory: any[] = [];

console.log(`\n🔑 Загружено ключей: ${Object.keys(userApiKeys).length} из 10 бирж`);
if (Object.keys(userApiKeys).length > 0) {
  console.log('   Биржи с ключами:', Object.keys(userApiKeys).join(', '));
}

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, perMessageDeflate: false });

wss.on('connection', (ws: WebSocket) => {
  connectedClients++;
  console.log(`✅ Клиент подключен (всего: ${connectedClients})`);

  if (signalHistory.length > 0) {
    ws.send(JSON.stringify({
      type: 'HISTORY',
      data: signalHistory.slice(-50)
    }));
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
          userApiKeys[command.exchange] = {
            key: command.key,
            secret: command.secret,
            passphrase: command.passphrase
          };
          console.log(`🔑 Ключ для ${command.exchange} обновлен`);

          ws.send(JSON.stringify({
            type: 'KEY_SAVED',
            exchange: command.exchange,
            success: true
          }));
          break;

        case 'START_BOT':
          isBotRunning = true;
          console.log('🚀 Робот запущен');
          broadcast({
            type: 'SYSTEM',
            message: '🚀 Робот запущен в режиме торговли',
            timestamp: Date.now()
          });
          break;

        case 'STOP_BOT':
          isBotRunning = false;
          console.log('🛑 Робот остановлен');
          broadcast({
            type: 'SYSTEM',
            message: '🛑 Робот остановлен',
            timestamp: Date.now()
          });
          break;

        case 'GET_KEYS':
          const keyList = Object.keys(userApiKeys).map(ex => ({
            exchange: ex,
            hasKey: !!userApiKeys[ex].key,
            hasSecret: !!userApiKeys[ex].secret
          }));
          ws.send(JSON.stringify({
            type: 'KEYS_LIST',
            data: keyList
          }));
          break;

        case 'DELETE_KEY':
          if (userApiKeys[command.exchange]) {
            delete userApiKeys[command.exchange];
            ws.send(JSON.stringify({
              type: 'KEY_DELETED',
              exchange: command.exchange,
              success: true
            }));
          }
          break;

        case 'PING':
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          break;
      }
    } catch (e) {
      console.error('Ошибка обработки команды:', e);
      ws.send(JSON.stringify({
        type: 'ERROR',
        message: 'Неверный формат команды'
      }));
    }
  });

  ws.on('close', () => {
    connectedClients--;
    console.log(`❌ Клиент отключен (осталось: ${connectedClients})`);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

function broadcast(data: any) {
  const message = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

core.on('signal', (signal) => {
  signalHistory.push(signal);
  if (signalHistory.length > 1000) signalHistory.shift();

  broadcast({
    type: 'SIGNAL',
    data: signal
  });

  if (isBotRunning) {
    if (userApiKeys[signal.buyEx] && userApiKeys[signal.sellEx]) {
      executor.execute(signal, userApiKeys)
        .then(results => {
          broadcast({
            type: 'TRADE_RESULT',
            data: {
              signal,
              results,
              timestamp: Date.now()
            }
          });
        })
        .catch(err => {
          broadcast({
            type: 'TRADE_ERROR',
            data: {
              signal,
              error: err.message,
              timestamp: Date.now()
            }
          });
        });
    }
  }
});

core.on('error', ({ exchange, error }) => {
  broadcast({
    type: 'EXCHANGE_ERROR',
    data: {
      exchange,
      error: error.message,
      timestamp: Date.now()
    }
  });
});

app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));
app.use('/src', express.static(path.join(__dirname, '../client/src')));

app.get('/api/stats', (req, res) => {
  res.json({
    clients: connectedClients,
    botRunning: isBotRunning,
    exchanges: EXCHANGES_LIST.length,
    signals24h: signalHistory.filter(s => 
      Date.now() - s.timestamp < 24 * 60 * 60 * 1000
    ).length,
    uptime: process.uptime()
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`
    ╔══════════════════════════════════════════════════╗
    ║     🚀 NEON ARBITRAGE PRO SERVER v2.0           ║
    ╠══════════════════════════════════════════════════╣
    ║  URL:        http://localhost:${PORT}                  ║
    ║  WebSocket:  ws://localhost:${PORT}                    ║
    ║  Бирж:       ${EXCHANGES_LIST.length} (10 ликвидных)          ║
    ║  Ключей:     ${Object.keys(userApiKeys).length}/10                  ║
    ║  Режим:      ${process.env.NODE_ENV || 'development'}                 ║
    ║  Статус:     🟢 Активен                          ║
    ╚══════════════════════════════════════════════════╝
  `);
});

process.on('SIGTERM', () => {
  console.log('Получен сигнал SIGTERM, завершаем работу...');
  core.stop();
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Получен сигнал SIGINT, завершаем работу...');
  core.stop();
  server.close(() => {
    process.exit(0);
  });
});