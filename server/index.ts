import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { ArbitrageCore } from './ArbitrageCore';
import { TradeExecutor } from './TradeExecutor';
import { ApiKeys } from './types';

// Загрузка переменных окружения
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, perMessageDeflate: false });

// Список бирж
const EXCHANGES_LIST = [
  'binance', 'bybit', 'okx', 'huobi', 'mexc', 
  'gateio', 'kucoin', 'kraken', 'bitget', 'coinbase'
];

// Инициализация модулей
const core = new ArbitrageCore();
const executor = new TradeExecutor(EXCHANGES_LIST);

// Хранилище данных
let userApiKeys: Record<string, ApiKeys> = {};
let isBotRunning = false;
let connectedClients = 0;
let signalHistory: any[] = [];

// WebSocket подключения
wss.on('connection', (ws: WebSocket) => {
  connectedClients++;
  console.log(`✅ Клиент подключен (всего: ${connectedClients})`);

  // Отправка истории сигналов новому клиенту
  if (signalHistory.length > 0) {
    ws.send(JSON.stringify({
      type: 'HISTORY',
      data: signalHistory.slice(-50) // Последние 50 сигналов
    }));
  }

  // Отправка статуса бота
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

          // Подтверждение сохранения
          ws.send(JSON.stringify({
            type: 'KEY_SAVED',
            exchange: command.exchange,
            success: true
          }));
          break;

        case 'START_BOT':
          isBotRunning = true;
          console.log('🚀 Робот запущен');

          // Рассылка всем клиентам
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
          // Отправка списка сохраненных ключей (без секретов)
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

// Функция рассылки всем клиентам
function broadcast(data: any) {
  const message = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// Обработка сигналов арбитража
core.on('signal', (signal) => {
  // Добавляем в историю
  signalHistory.push(signal);
  if (signalHistory.length > 1000) signalHistory.shift();

  // Рассылаем сигнал всем клиентам
  broadcast({
    type: 'SIGNAL',
    data: signal
  });

  // Если бот запущен и есть ключи - исполняем сделку
  if (isBotRunning) {
    if (userApiKeys[signal.buyEx] && userApiKeys[signal.sellEx]) {
      executor.execute(signal, userApiKeys)
        .then(results => {
          // Рассылаем результат сделки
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
    } else {
      // Нет ключей для одной из бирж
      broadcast({
        type: 'SYSTEM',
        message: `⚠️ Нет ключей для ${signal.buyEx} или ${signal.sellEx}`,
        timestamp: Date.now()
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

// Запуск ядра арбитража
core.start().catch(console.error);

// API endpoints для REST
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Получение статистики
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

// Обработка 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '../client/404.html'));
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`
    ╔══════════════════════════════════════════════════╗
    ║     🚀 NEON ARBITRAGE PRO SERVER v2.0           ║
    ╠══════════════════════════════════════════════════╣
    ║  URL:        http://localhost:${PORT}                  ║
    ║  WebSocket:  ws://localhost:${PORT}                    ║
    ║  Бирж:       ${EXCHANGES_LIST.length} (10 ликвидных)          ║
    ║  Режим:      Сигналы + Авто-торговля             ║
    ║  Статус:     🟢 Активен                          ║
    ╚══════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Получен сигнал SIGTERM, завершаем работу...');
  core.stop();
  server.close(() => {
    process.exit(0);
  });
});