import React, { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import MarketMonitor from './components/MarketMonitor';
import './styles.css';

interface TickerData {
  exchange: string;
  symbol: string;
  bid: number;
  ask: number;
  timestamp: number;
}

interface MarketPulseData {
  exchange: string;
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: number;
}

interface SignalData {
  id: string;
  symbol: string;
  buyEx: string;
  sellEx: string;
  profit: number;
  grossProfit: number;
  netProfit: number;
  netProfitInDollars: number;
  buyPrice: number;
  sellPrice: number;
  buyFee: number;
  sellFee: number;
  networkFee: number;
  networkFeeInDollars: number;
  totalFees: number;
  confidence?: number;
  timestamp: number;
}

interface UserData {
  email: string;
}

interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

// Получаем токен из localStorage
const token = localStorage.getItem('token');

// Исправленное подключение Socket.io
const socket: Socket = io({
  auth: { token },
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  timeout: 10000
});

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!token);
  const [user, setUser] = useState<UserData | null>(null);
  const [signals, setSignals] = useState<SignalData[]>([]);
  const [marketPulse, setMarketPulse] = useState<MarketPulseData[]>([]);
  const [tickers, setTickers] = useState<Record<string, TickerData>>({});
  const [exchanges, setExchanges] = useState<string[]>([]);
  const [exchangeToggles, setExchangeToggles] = useState<Record<string, boolean>>({});
  const [exchangeFees, setExchangeFees] = useState<Record<string, number>>({});
  const [profitThreshold, setProfitThreshold] = useState<number>(0.3);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Состояния для слайдеров
  const [isSignalBotActive, setIsSignalBotActive] = useState<boolean>(false);
  const [isTradingBotActive, setIsTradingBotActive] = useState<boolean>(false);

  // Формы авторизации
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirm, setRegisterConfirm] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!token) return;

    // Обработчики сокета
    socket.on('connect', () => {
      console.log('✅ Socket connected');
      setIsConnected(true);
      addNotification('✅ Подключено к серверу', 'success');
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setIsConnected(false);
      addNotification('❌ Отключено от сервера', 'error');
    });

    socket.on('auth_success', (data: { user: UserData }) => {
      console.log('✅ Auth success:', data.user);
      setUser(data.user);
      addNotification(`👋 Добро пожаловать, ${data.user.email}!`, 'success');
    });

    socket.on('status', (data: any) => {
      console.log('📊 Status update:', data);
      if (data.signalBot !== undefined) setIsSignalBotActive(data.signalBot);
      if (data.tradingBot !== undefined) setIsTradingBotActive(data.tradingBot);
    });

    socket.on('market_pulse', (data: MarketPulseData) => {
      // Обновляем marketPulse с ререндером
      setMarketPulse(prev => {
        const newPulse = [data, ...prev].slice(0, 50);
        return newPulse;
      });
    });

    socket.on('market_pulse_history', (data: MarketPulseData[]) => {
      console.log('📈 Market pulse history:', data.length);
      setMarketPulse(data);
    });

    socket.on('ticker_update', (data: TickerData) => {
      setTickers(prev => ({
        ...prev,
        [`${data.symbol}-${data.exchange}`]: {
          ...data,
          timestamp: Date.now()
        }
      }));
    });

    socket.on('signal', (data: SignalData) => {
      console.log('📊 New signal:', data.symbol);
      setSignals(prev => [data, ...prev].slice(0, 50));
      addNotification(`📊 Сигнал: ${data.symbol} +${data.netProfit}%`, 'info');
    });

    socket.on('exchanges', (data: string[]) => {
      console.log('📋 Exchanges:', data);
      setExchanges(data);
    });

    socket.on('exchangeToggles', (data: Record<string, boolean>) => {
      setExchangeToggles(data);
    });

    socket.on('exchangeFees', (data: Record<string, number>) => {
      setExchangeFees(data);
    });

    socket.on('profitThreshold', (data: number) => {
      setProfitThreshold(data);
    });

    socket.on('status_update', (data: { type: string; message: string }) => {
      setStatusMessage(data.message);
      addNotification(data.message, data.type as any);
    });

    socket.on('system', (data: { message: string; type: string }) => {
      addNotification(data.message, data.type as any);
    });

    socket.on('exchangeError', ({ exchange, error }: { exchange: string; error: string }) => {
      addNotification(`⚠️ Ошибка ${exchange}: ${error}`, 'error');
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('auth_success');
      socket.off('status');
      socket.off('market_pulse');
      socket.off('market_pulse_history');
      socket.off('ticker_update');
      socket.off('signal');
      socket.off('exchanges');
      socket.off('exchangeToggles');
      socket.off('exchangeFees');
      socket.off('profitThreshold');
      socket.off('status_update');
      socket.off('system');
      socket.off('exchangeError');
    };
  }, []);

  const addNotification = (message: string, type: 'success' | 'error' | 'info' | 'warning') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  const sendCommand = (action: string, data: any = {}) => {
    if (socket && socket.connected) {
      console.log('📨 Sending command:', action, data);
      socket.emit('command', { action, ...data });
    } else {
      addNotification('❌ Нет подключения к серверу', 'error');
    }
  };

  const handleSignalBotToggle = (active: boolean) => {
    setIsSignalBotActive(active);
    sendCommand(active ? 'START_SIGNAL_BOT' : 'STOP_SIGNAL_BOT');
  };

  const handleTradingBotToggle = (active: boolean) => {
    setIsTradingBotActive(active);
    sendCommand(active ? 'START_TRADING_BOT' : 'STOP_TRADING_BOT');
  };

  const handleLogin = async () => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        window.location.reload();
      } else {
        setAuthError(data.error || 'Ошибка входа');
      }
    } catch (error) {
      setAuthError('Ошибка соединения');
    }
  };

  const handleRegister = async () => {
    if (registerPassword !== registerConfirm) {
      setAuthError('Пароли не совпадают');
      return;
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registerEmail, password: registerPassword })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        window.location.reload();
      } else {
        setAuthError(data.error || 'Ошибка регистрации');
      }
    } catch (error) {
      setAuthError('Ошибка соединения');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/';
  };

  // Если не авторизован, показываем форму входа
  if (!isAuthenticated) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h1 className="glow-text">NEON ARBITRAGE PRO</h1>
          <div className="auth-tabs">
            <button className="auth-tab active">Вход</button>
            <button className="auth-tab">Регистрация</button>
          </div>

          <div className="auth-form">
            <input
              type="email"
              placeholder="Email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="auth-input"
            />
            <input
              type="password"
              placeholder="Пароль"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="auth-input"
            />
            {authError && <div className="auth-error">{authError}</div>}
            <button className="auth-button" onClick={handleLogin}>ВОЙТИ</button>
          </div>
        </div>
      </div>
    );
  }

  // Основной интерфейс для авторизованных пользователей
  return (
    <div className="app">
      {/* Индикатор подключения */}
      <div className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
        <span className="dot"></span>
        <span>{isConnected ? 'LIVE' : 'OFFLINE'}</span>
      </div>

      {/* Уведомления */}
      <div className="notifications-container">
        {notifications.map(n => (
          <div key={n.id} className={`notification ${n.type}`}>
            {n.message}
          </div>
        ))}
      </div>

      {/* Шапка с кнопкой выхода */}
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h1 className="glow-text">NEON ARBITRAGE PRO</h1>
          {user && (
            <div className="user-info">
              <span className="user-email">{user.email}</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="stats-panel">
            <div className="stat-item">
              <span className="stat-label">Сигналы</span>
              <span className="stat-value">{signals.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Порог</span>
              <span className="stat-value">{profitThreshold}%</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 ВЫЙТИ
          </button>
        </div>
      </header>

      {/* Слайдеры управления ботами */}
      <div className="bot-controls-panel">
        <div className="bot-control-item">
          <span className="bot-label">📡 SIGNAL BOT</span>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              checked={isSignalBotActive}
              onChange={(e) => handleSignalBotToggle(e.target.checked)}
            />
            <span className="toggle-slider">
              <span className="toggle-on">ON</span>
              <span className="toggle-off">OFF</span>
            </span>
          </label>
        </div>
        <div className="bot-control-item">
          <span className="bot-label">💰 TRADING BOT</span>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              checked={isTradingBotActive}
              onChange={(e) => handleTradingBotToggle(e.target.checked)}
            />
            <span className="toggle-slider">
              <span className="toggle-on">ON</span>
              <span className="toggle-off">OFF</span>
            </span>
          </label>
        </div>
      </div>

      {/* Статус сообщение */}
      {statusMessage && (
        <div className="status-message info">
          ℹ️ {statusMessage}
        </div>
      )}

      {/* Market Monitor */}
      <MarketMonitor marketPulse={marketPulse} profitThreshold={profitThreshold} />

      {/* Таблица сигналов */}
      <main className="main-content">
        <div className="signals-table">
          <div className="table-header">
            <div>BUY EXCHANGE</div>
            <div>PRICE</div>
            <div>SELL EXCHANGE</div>
            <div>PRICE</div>
            <div>SPREAD</div>
            <div>NETWORK FEE</div>
            <div>NET PROFIT</div>
            <div>ACTION</div>
          </div>

          <div id="signals-container">
            {signals.length === 0 ? (
              <div className="no-signals">
                <div className="loader"></div>
                <p>Ожидание сигналов от бирж...</p>
                <p className="hint">Текущий порог профита: {profitThreshold}%</p>
              </div>
            ) : (
              signals.map((signal, index) => {
                const isLive = tickers[`${signal.symbol}-${signal.buyEx}`] && 
                              tickers[`${signal.symbol}-${signal.sellEx}`];

                return (
                  <div key={signal.id || index} className={`signal-row ${isLive ? 'live' : ''}`}>
                    <div className="exchange-badge">
                      <span className="pair-name neon">{signal.symbol}</span>
                      <span className="exchange-name">{signal.buyEx.toUpperCase()}</span>
                      <span className="exchange-fee">комиссия {signal.buyFee}%</span>
                    </div>
                    <div>
                      <span className="price-value neon-text">${signal.buyPrice.toFixed(2)}</span>
                    </div>
                    <div className="exchange-badge">
                      <span className="pair-name neon">{signal.symbol}</span>
                      <span className="exchange-name">{signal.sellEx.toUpperCase()}</span>
                      <span className="exchange-fee">комиссия {signal.sellFee}%</span>
                    </div>
                    <div>
                      <span className="price-value neon-text">${signal.sellPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="spread-value neon-text">SPREAD: {signal.grossProfit}%</span>
                    </div>
                    <div>
                      <span className="volume-value">${signal.networkFeeInDollars.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className={`profit-value ${signal.netProfit > 0 ? 'positive neon-profit' : 'negative'}`}>
                        NET PROFIT: {signal.netProfit > 0 ? '+' : ''}{signal.netProfit}%
                      </span>
                      <small className="neusd">${signal.netProfitInDollars.toFixed(2)}</small>
                    </div>
                    <div>
                      <button className="action-btn execute">
                        EXECUTE
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;