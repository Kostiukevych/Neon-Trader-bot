import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';
import net from 'net';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sequelize, initDatabase } from './database.js';
import User from './models/User.js';
import { authenticateToken, AuthRequest, JWT_SECRET } from './middleware/auth.js';
import { ArbitrageCore } from './ArbitrageCore.js';
import { TradeExecutor } from './TradeExecutor.js';
import { ApiKeys, ArbitrageSignal } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

// Загружаем конфигурацию
const envPath = path.join(process.cwd(), 'my.env');
if (fs.existsSync(envPath)) {
  console.log(`✅ Загружаем конфигурацию из: ${envPath}`);
  dotenv.config({ path: envPath });
} else {
  console.log('⚠️ my.env не найден, использую переменные окружения');
}

// Список всех бирж
const EXCHANGES_LIST = [
  'binance', 'bybit', 'okx', 'huobi', 'mexc', 
  'gateio', 'kucoin', 'kraken', 'bitget', 'coinbase'
];

// Комиссии бирж
const EXCHANGE_FEES: Record<string, number> = {
  binance: 0.1,
  bybit: 0.1,
  okx: 0.1,
  huobi: 0.2,
  mexc: 0.2,
  gateio: 0.2,
  kucoin: 0.1,
  kraken: 0.16,
  bitget: 0.1,
  coinbase: 0.5
};

// Комиссии сети
const NETWORK_FEES: Record<string, number> = {
  'BTC': 0.0005,
  'ETH': 0.003,
  'SOL': 0.01,
  'BNB': 0.005,
  'XRP': 0.25,
  'USDT': 1.0,
  'USDC': 1.0
};

// Порог профита из конфига
const PROFIT_THRESHOLD = parseFloat(process.env.PROFIT_THRESHOLD || '0.3');

console.log(`\n📊 Будет подключено ${EXCHANGES_LIST.length} бирж:`);
console.log(`📈 Порог профита: ${PROFIT_THRESHOLD}%`);

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const core = new ArbitrageCore();
const executor = new TradeExecutor(EXCHANGES_LIST);

// Хранилище активных пользовательских сессий
let userSockets: Map<number, Socket> = new Map();
let userData: Map<number, {
  isSignalBotRunning: boolean;
  isTradingBotRunning: boolean;
  signalHistory: any[];
  activeArbitrageCycles: Map<string, any>;
  exchangeToggles: Record<string, boolean>;
  lastTickerTime: Record<string, number>;
  opportunities: any[];
  marketPulse: any[];
}> = new Map();

// Инициализация БД
await initDatabase();

// Express middleware
app.use(express.json());

// Auth endpoints
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email и пароль обязательны' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь уже существует' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);

    const user = await User.create({
      email,
      password: hashedPassword,
      apiKeys: '{}'
    });

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка регистрации:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email и пароль обязательны' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const isValid = bcrypt.compareSync(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Защищенные API endpoints
app.get('/api/user/profile', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    res.json({
      id: user.id,
      email: user.email
    });
  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/user/apikeys', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const { exchange, key, secret, passphrase } = req.body;

    const currentKeys = user.decryptApiKeys(JWT_SECRET);
    currentKeys[exchange] = { key, secret, passphrase };

    user.apiKeys = User.encryptApiKeys(currentKeys, JWT_SECRET);
    await user.save();

    res.json({ success: true, message: `Ключи для ${exchange} сохранены` });

  } catch (error) {
    console.error('Ошибка сохранения ключей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/user/apikeys', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const keys = user.decryptApiKeys(JWT_SECRET);

    const keyInfo = Object.keys(keys).map(ex => ({
      exchange: ex,
      hasKey: !!keys[ex]?.key,
      hasSecret: !!keys[ex]?.secret
    }));

    res.json(keyInfo);

  } catch (error) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// WebSocket с аутентификацией
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Токен не предоставлен'));
    }

    const decoded: any = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(decoded.userId);

    if (!user) {
      return next(new Error('Пользователь не найден'));
    }

    socket.data.user = user;
    socket.data.userId = user.id;
    next();
  } catch (error) {
    next(new Error('Недействительный токен'));
  }
});

io.on('connection', (socket) => {
  const user = socket.data.user as User;
  const userId = user.id;

  console.log(`✅ Пользователь ${user.email} подключен (ID: ${userId})`);

  if (!userData.has(userId)) {
    userData.set(userId, {
      isSignalBotRunning: false,
      isTradingBotRunning: false,
      signalHistory: [],
      activeArbitrageCycles: new Map(),
      exchangeToggles: EXCHANGES_LIST.reduce((acc, ex) => ({ ...acc, [ex]: true }), {}),
      lastTickerTime: {},
      opportunities: [],
      marketPulse: []
    });
  }

  userSockets.set(userId, socket);

  const userState = userData.get(userId)!;

  socket.emit('auth_success', {
    user: {
      email: user.email
    }
  });

  socket.emit('status', {
    signalBot: userState.isSignalBotRunning,
    tradingBot: userState.isTradingBotRunning,
    exchanges: EXCHANGES_LIST.length,
    clients: userSockets.size,
    activeCycles: userState.activeArbitrageCycles.size,
    opportunitiesCount: userState.opportunities.length,
    profitThreshold: PROFIT_THRESHOLD
  });

  socket.emit('exchanges', EXCHANGES_LIST);
  socket.emit('exchangeToggles', userState.exchangeToggles);
  socket.emit('exchangeFees', EXCHANGE_FEES);
  socket.emit('networkFees', NETWORK_FEES);
  socket.emit('profitThreshold', PROFIT_THRESHOLD);

  if (userState.signalHistory.length > 0) {
    socket.emit('history', userState.signalHistory.slice(-50));
  }

  if (userState.marketPulse.length > 0) {
    socket.emit('market_pulse_history', userState.marketPulse.slice(-50));
  }

  socket.on('command', async (command) => {
    console.log(`📨 Команда от ${user.email}:`, command.action);

    switch (command.action) {
      case 'START_SIGNAL_BOT':
        userState.isSignalBotRunning = true;
        socket.emit('system', { message: '🚀 Signal Bot запущен', type: 'success' });
        socket.emit('status', { signalBot: true });
        break;

      case 'STOP_SIGNAL_BOT':
        userState.isSignalBotRunning = false;
        socket.emit('system', { message: '🛑 Signal Bot остановлен', type: 'warning' });
        socket.emit('status', { signalBot: false });
        break;

      case 'START_TRADING_BOT':
        userState.isTradingBotRunning = true;
        socket.emit('system', { message: '💰 Trading Bot запущен', type: 'success' });
        socket.emit('status', { tradingBot: true });
        break;

      case 'STOP_TRADING_BOT':
        userState.isTradingBotRunning = false;
        socket.emit('system', { message: '🛑 Trading Bot остановлен', type: 'warning' });
        socket.emit('status', { tradingBot: false });
        break;

      case 'TOGGLE_EXCHANGE':
        userState.exchangeToggles[command.exchange] = command.enabled;
        console.log(`🔄 Пользователь ${user.email} ${command.enabled ? 'включил' : 'отключил'} ${command.exchange}`);
        socket.emit('exchangeToggles', userState.exchangeToggles);
        socket.emit('system', {
          message: `${command.enabled ? '✅' : '🔴'} Биржа ${command.exchange} ${command.enabled ? 'включена' : 'отключена'}`,
          type: command.enabled ? 'success' : 'warning'
        });
        break;

      case 'SAVE_API_KEY':
        try {
          const currentKeys = user.decryptApiKeys(JWT_SECRET);
          currentKeys[command.exchange] = {
            key: command.key,
            secret: command.secret,
            passphrase: command.passphrase
          };
          user.apiKeys = User.encryptApiKeys(currentKeys, JWT_SECRET);
          await user.save();
          socket.emit('system', { message: `✅ Ключи для ${command.exchange} сохранены`, type: 'success' });
        } catch (error) {
          socket.emit('system', { message: `❌ Ошибка сохранения ключей`, type: 'error' });
        }
        break;

      case 'EXECUTE_ARBITRAGE':
        const userKeys = user.decryptApiKeys(JWT_SECRET);
        if (userKeys[command.signal.buyEx] && userKeys[command.signal.sellEx]) {
          executeArbitrageForUser(userId, command.signal, userKeys);
        } else {
          socket.emit('system', {
            message: `❌ Нет API ключей для ${command.signal.buyEx} или ${command.signal.sellEx}`,
            type: 'error'
          });
        }
        break;
    }
  });

  socket.on('disconnect', () => {
    console.log(`❌ Пользователь ${user.email} отключен`);
    userSockets.delete(userId);
  });
});

async function executeArbitrageForUser(userId: number, signal: any, keys: any) {
  const userState = userData.get(userId);
  if (!userState) return;

  const cycleId = `${signal.id}-${Date.now()}`;

  console.log(`\n🔄 ЗАПУСК АРБИТРАЖА для пользователя ${userId} [${cycleId}]`);

  userState.activeArbitrageCycles.set(cycleId, {
    id: cycleId,
    signal,
    status: 'started',
    startTime: Date.now(),
    steps: []
  });

  const socket = userSockets.get(userId);
  if (socket) {
    socket.emit('arbitrage_started', { cycleId, signal });
  }

  try {
    const userExecutor = new TradeExecutor(EXCHANGES_LIST);

    const apiKeys: Record<string, ApiKeys> = {};
    Object.keys(keys).forEach(ex => {
      if (keys[ex]?.key) {
        apiKeys[ex] = keys[ex];
      }
    });

    const results = await userExecutor.executeArbitrageCycle(signal, apiKeys);

    const cycle = userState.activeArbitrageCycles.get(cycleId);
    if (cycle) {
      cycle.status = results[results.length - 1]?.success ? 'completed' : 'failed';
      cycle.endTime = Date.now();
      cycle.results = results;
    }

    if (socket) {
      socket.emit('arbitrage_completed', {
        cycleId,
        signal,
        results,
        success: results[results.length - 1]?.success || false
      });
    }

  } catch (error: any) {
    console.error(`❌ Ошибка в цикле для пользователя ${userId}:`, error.message);

    const cycle = userState.activeArbitrageCycles.get(cycleId);
    if (cycle) {
      cycle.status = 'crashed';
      cycle.endTime = Date.now();
      cycle.error = error.message;
    }

    if (socket) {
      socket.emit('arbitrage_error', { cycleId, signal, error: error.message });
    }
  }

  setTimeout(() => {
    userState.activeArbitrageCycles.delete(cycleId);
  }, 3600000);
}

core.on('ticker', (tickerData) => {
  const marketPulseData = {
    exchange: tickerData.exchange,
    symbol: tickerData.symbol,
    bid: tickerData.bid,
    ask: tickerData.ask,
    spread: ((tickerData.ask - tickerData.bid) / tickerData.bid) * 100,
    timestamp: Date.now()
  };

  userSockets.forEach((socket, userId) => {
    const userState = userData.get(userId);
    if (userState && userState.exchangeToggles[tickerData.exchange]) {
      userState.lastTickerTime[tickerData.exchange] = Date.now();

      userState.marketPulse.unshift(marketPulseData);
      if (userState.marketPulse.length > 100) userState.marketPulse.pop();

      socket.emit('market_pulse', marketPulseData);
      socket.emit('ticker_update', tickerData);
    }
  });
});

core.on('signal', (signal) => {
  userSockets.forEach((socket, userId) => {
    const userState = userData.get(userId);
    if (userState && userState.exchangeToggles[signal.buyEx] && userState.exchangeToggles[signal.sellEx]) {

      const buyFee = EXCHANGE_FEES[signal.buyEx] || 0.2;
      const sellFee = EXCHANGE_FEES[signal.sellEx] || 0.2;

      const baseCurrency = signal.symbol.split('/')[0];
      const networkFee = NETWORK_FEES[baseCurrency] || NETWORK_FEES['USDT'];
      const networkFeeInDollars = networkFee * signal.sellPrice;
      const totalFeesPercent = buyFee + sellFee + (networkFeeInDollars / signal.buyPrice) * 100;
      const netProfit = signal.profit - totalFeesPercent;
      const netProfitInDollars = (signal.sellPrice - signal.buyPrice) * 0.01 - networkFeeInDollars;

      const signalWithFees = {
        ...signal,
        grossProfit: signal.rawProfit || signal.profit,
        netProfit: Number(netProfit.toFixed(3)),
        netProfitInDollars: Number(netProfitInDollars.toFixed(2)),
        buyFee,
        sellFee,
        networkFee,
        networkFeeInDollars: Number(networkFeeInDollars.toFixed(2)),
        totalFees: Number(totalFeesPercent.toFixed(3)),
        timestamp: Date.now(),
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      };

      userState.signalHistory.push(signalWithFees);
      if (userState.signalHistory.length > 1000) userState.signalHistory.shift();

      userState.opportunities = userState.signalHistory.filter(s => s.netProfit > 0);

      socket.emit('signal', signalWithFees);

      if (userState.isTradingBotRunning) {
        const userKeys = socket.data.user.decryptApiKeys(JWT_SECRET);
        if (userKeys[signal.buyEx] && userKeys[signal.sellEx] && netProfitInDollars > 0) {
          executeArbitrageForUser(userId, signalWithFees, userKeys);
        }
      }
    }
  });
});

setInterval(() => {
  userSockets.forEach((socket, userId) => {
    const userState = userData.get(userId);
    if (userState && userState.isSignalBotRunning && userState.opportunities.length === 0) {
      socket.emit('status_update', {
        type: 'info',
        message: `System Active: Scanning... (Current threshold > ${PROFIT_THRESHOLD}%)`
      });
    }
  });
}, 10000);

core.on('error', ({ exchange, error }) => {
  console.error(`❌ Ошибка биржи ${exchange}:`, error.message);
  userSockets.forEach(socket => {
    socket.emit('exchangeError', { exchange, error: error.message });
  });
});

app.get('/api/stats', (req, res) => {
  res.json({
    clients: userSockets.size,
    exchanges: EXCHANGES_LIST.length,
    profitThreshold: PROFIT_THRESHOLD,
    uptime: process.uptime()
  });
});

// Функция для поиска свободного порта
function findAvailablePort(startPort: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(startPort, '0.0.0.0', () => {
      server.close(() => {
        resolve(startPort);
      });
    });
    server.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        // Порт занят, пробуем следующий
        resolve(findAvailablePort(startPort + 1));
      } else {
        reject(err);
      }
    });
  });
}

// Запуск сервера с автоматическим поиском свободного порта
async function startServer() {
  try {
    const desiredPort = parseInt(process.env.PORT || '5000');
    const availablePort = await findAvailablePort(desiredPort);

    // Запускаем сервер на динамическом порту (0 означает любой свободный)
    server.listen(0, '0.0.0.0', () => {
      const address = server.address();
      const port = typeof address === 'string' ? 0 : address?.port;
      
      if (port) {
        fs.writeFileSync(path.join(process.cwd(), '.server-port'), port.toString());
        console.log(`✅ Сервер запущен на порту: ${port}`);
      }

      console.log(`
    ╔══════════════════════════════════════════════════╗
    ║     🚀 NEON ARBITRAGE PRO SERVER v4.0           ║
    ╠══════════════════════════════════════════════════╣
    ║  Порт:        ${port} (динамический)                ║
    ║  Бирж:        ${EXCHANGES_LIST.length} (10 ликвидных)          ║
    ║  Порог профита: ${PROFIT_THRESHOLD}%                          ║
    ║  Пользователи: ${userSockets.size} активных                   ║
    ║  LIVE поток:   Активирован                         ║
    ║  Статус:      🟢 Запущен                          ║
    ╚══════════════════════════════════════════════════╝
      `);

      core.start().catch(console.error);
    });
  } catch (error) {
    console.error('❌ Не удалось запустить сервер:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n📴 Получен сигнал завершения, останавливаем сервер...');
  executor.clearCache();
  core.stop();
  await sequelize.close();
  server.close(() => {
    console.log('✅ Сервер остановлен');
    process.exit(0);
  });
});

process.on('SIGTERM', async () => {
  console.log('\n📴 Получен сигнал завершения, останавливаем сервер...');
  executor.clearCache();
  core.stop();
  await sequelize.close();
  server.close(() => {
    console.log('✅ Сервер остановлен');
    process.exit(0);
  });
});