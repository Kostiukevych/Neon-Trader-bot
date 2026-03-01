import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './styles.css';

// ВАЖНО: относительный путь! Без localhost
const socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  timeout: 10000
});

// Типы данных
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
  timestamp: number;
}

interface Notification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

// Константы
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

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [marketPulse, setMarketPulse] = useState<MarketPulseData[]>([]);
  const [signals, setSignals] = useState<SignalData[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profitThreshold, setProfitThreshold] = useState(0.3);
  const [stats, setStats] = useState({ clients: 0, exchanges: 10 });
  const [isSignalBotActive, setIsSignalBotActive] = useState(false);
  const [isTradingBotActive, setIsTradingBotActive] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState('');
  const [apiKeys, setApiKeys] = useState({ key: '', secret: '', passphrase: '' });
  const [exchangeToggles, setExchangeToggles] = useState<Record<string, boolean>>(
    Object.keys(EXCHANGE_FEES).reduce((acc, ex) => ({ ...acc, [ex]: true }), {})
  );

  // WebSocket обработчики
  useEffect(() => {
    console.log('App mounted, connecting to server...');

    socket.on('connect', () => {
      console.log('✅ Connected to server');
      setIsConnected(true);
      addNotification('✅ Подключено к серверу', 'success');
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setIsConnected(false);
      addNotification('❌ Отключено от сервера', 'error');
    });

    socket.on('connect_error', (err) => {
      console.error('Connection error:', err);
      addNotification('❌ Ошибка подключения к серверу', 'error');
    });

    socket.on('market_pulse', (data: MarketPulseData) => {
      setMarketPulse(prev => [data, ...prev].slice(0, 50));
    });

    socket.on('signal', (data: SignalData) => {
      setSignals(prev => [data, ...prev].slice(0, 100));
      addNotification(`📊 Сигнал: ${data.symbol} +${data.netProfit}%`, 'info');
    });

    socket.on('stats', (data: any) => {
      setStats(data);
    });

    socket.on('profitThreshold', (data: number) => {
      setProfitThreshold(data);
    });

    socket.on('status', (data: any) => {
      if (data.signalBot !== undefined) setIsSignalBotActive(data.signalBot);
      if (data.tradingBot !== undefined) setIsTradingBotActive(data.tradingBot);
    });

    socket.on('system', (data: { message: string; type: string }) => {
      addNotification(data.message, data.type as any);
    });

    socket.on('exchangeError', ({ exchange, error }: { exchange: string; error: string }) => {
      addNotification(`⚠️ Ошибка ${exchange}: ${error}`, 'error');
    });

    socket.on('arbitrage_started', (data: any) => {
      addNotification(`🔄 Запущен арбитраж: ${data.signal.symbol}`, 'info');
    });

    socket.on('arbitrage_completed', (data: any) => {
      if (data.success) {
        addNotification(`✅ Арбитраж завершен с прибылью +${data.signal.netProfit}%`, 'success');
      }
    });

    // Запрос статистики
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error('API error:', err));

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('market_pulse');
      socket.off('signal');
      socket.off('stats');
      socket.off('profitThreshold');
      socket.off('status');
      socket.off('system');
      socket.off('exchangeError');
      socket.off('arbitrage_started');
      socket.off('arbitrage_completed');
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
      socket.emit('command', { action, ...data });
    } else {
      addNotification('❌ Нет подключения к серверу', 'error');
    }
  };

  const toggleSignalBot = () => {
    const newState = !isSignalBotActive;
    setIsSignalBotActive(newState);
    sendCommand(newState ? 'START_SIGNAL_BOT' : 'STOP_SIGNAL_BOT');
  };

  const toggleTradingBot = () => {
    const newState = !isTradingBotActive;
    setIsTradingBotActive(newState);
    sendCommand(newState ? 'START_TRADING_BOT' : 'STOP_TRADING_BOT');
  };

  const toggleExchange = (exchange: string) => {
    const newState = !exchangeToggles[exchange];
    setExchangeToggles(prev => ({ ...prev, [exchange]: newState }));
    sendCommand('TOGGLE_EXCHANGE', { exchange, enabled: newState });
  };

  const saveApiKey = () => {
    if (!selectedExchange || !apiKeys.key || !apiKeys.secret) {
      addNotification('❌ Заполните все поля', 'error');
      return;
    }
    sendCommand('SAVE_API_KEY', {
      exchange: selectedExchange,
      key: apiKeys.key,
      secret: apiKeys.secret,
      passphrase: apiKeys.passphrase
    });
    addNotification(`✅ Ключи для ${selectedExchange} сохранены`, 'success');
    setSelectedExchange('');
    setApiKeys({ key: '', secret: '', passphrase: '' });
  };

  const executeTrade = (signal: SignalData) => {
    sendCommand('EXECUTE_ARBITRAGE', { signal });
    addNotification(`⚡ Запуск арбитража ${signal.symbol}`, 'info');
  };

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
    document.body.classList.toggle('menu-open', !menuOpen);
  };

  const changeNeonColor = (color: string) => {
    document.documentElement.style.setProperty('--neon-color', color);
  };

  const updateOpacity = (value: number) => {
    document.documentElement.style.setProperty('--card-bg', `rgba(10, 10, 26, ${value/100})`);
  };

  const getSpreadColor = (spread: number): string => {
    if (spread < 0) return 'negative';
    if (spread < profitThreshold) return 'below-threshold';
    return 'positive';
  };

  const formatTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="app">
      {/* Гамбургер меню */}
      <div className={`menu-btn ${menuOpen ? 'active' : ''}`} onClick={toggleMenu}>
        <span></span>
        <span></span>
        <span></span>
      </div>

      {/* Боковое меню */}
      <div className={`sidebar ${menuOpen ? 'active' : ''}`}>
        <div className="sidebar-header">
          <h2>⚡ НАСТРОЙКИ</h2>
        </div>
        <div className="sidebar-content">
          {/* Управление ботами */}
          <div className="sidebar-section">
            <h3>🤖 УПРАВЛЕНИЕ БОТАМИ</h3>
            <div className="bot-toggle">
              <span>
                <span className="icon">📡</span>
                Signal Bot
              </span>
              <label className="switch">
                <input 
                  type="checkbox" 
                  checked={isSignalBotActive}
                  onChange={toggleSignalBot}
                />
                <span className="slider"></span>
              </label>
            </div>
            <div className="bot-toggle">
              <span>
                <span className="icon">💰</span>
                Trading Bot
              </span>
              <label className="switch">
                <input 
                  type="checkbox" 
                  checked={isTradingBotActive}
                  onChange={toggleTradingBot}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>

          {/* Управление биржами */}
          <div className="sidebar-section">
            <h3>🔄 УПРАВЛЕНИЕ БИРЖАМИ</h3>
            {Object.keys(EXCHANGE_FEES).map(ex => (
              <div key={ex} className="exchange-toggle">
                <div className="exchange-info">
                  <span className="status-dot active"></span>
                  <span>{ex.toUpperCase()}</span>
                  <span className="exchange-fee">{EXCHANGE_FEES[ex]}%</span>
                </div>
                <label className="switch small">
                  <input 
                    type="checkbox" 
                    checked={exchangeToggles[ex]}
                    onChange={() => toggleExchange(ex)}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            ))}
          </div>

          {/* API настройки */}
          <div className="sidebar-section">
            <h3>🔑 API КЛЮЧИ</h3>
            <div className="api-form">
              <select 
                value={selectedExchange}
                onChange={(e) => setSelectedExchange(e.target.value)}
              >
                <option value="">Выберите биржу</option>
                {Object.keys(EXCHANGE_FEES).map(ex => (
                  <option key={ex} value={ex}>{ex.toUpperCase()}</option>
                ))}
              </select>
              {selectedExchange && (
                <>
                  <input 
                    type="password" 
                    placeholder="API Key" 
                    value={apiKeys.key}
                    onChange={(e) => setApiKeys({ ...apiKeys, key: e.target.value })}
                  />
                  <input 
                    type="password" 
                    placeholder="Secret Key" 
                    value={apiKeys.secret}
                    onChange={(e) => setApiKeys({ ...apiKeys, secret: e.target.value })}
                  />
                  {['okx', 'kucoin', 'bitget', 'coinbase'].includes(selectedExchange) && (
                    <input 
                      type="password" 
                      placeholder="Passphrase" 
                      value={apiKeys.passphrase}
                      onChange={(e) => setApiKeys({ ...apiKeys, passphrase: e.target.value })}
                    />
                  )}
                  <button onClick={saveApiKey}>СОХРАНИТЬ КЛЮЧИ</button>
                </>
              )}
            </div>
          </div>

          {/* Настройки внешнего вида */}
          <div className="sidebar-section">
            <h3>🎨 ОФОРМЛЕНИЕ</h3>
            <div className="color-picker">
              {['#00f3ff', '#ff00ff', '#00ff9d', '#ff0040', '#ffff00', '#9d00ff'].map(color => (
                <div 
                  key={color}
                  className="color-dot" 
                  style={{ background: color }}
                  onClick={() => changeNeonColor(color)}
                />
              ))}
            </div>
            <div className="slider-control">
              <label>Прозрачность карточек</label>
              <input 
                type="range" 
                min="0" 
                max="100" 
                defaultValue="85"
                onChange={(e) => updateOpacity(parseInt(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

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

      {/* Шапка */}
      <header className="header">
        <h1 className="glow-text">NEON ARBITRAGE PRO</h1>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div className="stats-panel">
            <div className="stat-item">
              <span className="stat-label">Клиенты</span>
              <span className="stat-value">{stats.clients}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Сигналы</span>
              <span className="stat-value">{signals.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Бирж</span>
              <span className="stat-value">{stats.exchanges}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Порог</span>
              <span className="stat-value">{profitThreshold}%</span>
            </div>
          </div>
          <button className="logout-btn">ВЫЙТИ</button>
        </div>
      </header>

      {/* Market Monitor */}
      <div className="market-monitor">
        <div className="monitor-header">
          <h3 className="neon-text">📡 LIVE MARKET PULSE</h3>
          <span className="monitor-badge">REAL-TIME</span>
        </div>
        <div className="monitor-content">
          {marketPulse.length === 0 ? (
            <div className="monitor-placeholder">
              <div className="loader-small"></div>
              <p>Ожидание данных от бирж...</p>
            </div>
          ) : (
            <div className="flow-list">
              {marketPulse.slice(0, 10).map((item, index) => (
                <div key={index} className="flow-item">
                  <div className="flow-item-header">
                    <span className="pair-name neon-pair">{item.symbol}</span>
                    <span className="exchange-name">{item.exchange}</span>
                    <span className="flow-time">{formatTime(item.timestamp)}</span>
                  </div>
                  <div className="flow-details">
                    <div className="flow-detail">
                      <span className="detail-label">ASK:</span>
                      <span className="detail-value neon-text">${item.ask.toFixed(2)}</span>
                    </div>
                    <div className="flow-detail">
                      <span className="detail-label">BID:</span>
                      <span className="detail-value neon-text">${item.bid.toFixed(2)}</span>
                    </div>
                    <div className="flow-detail">
                      <span className="detail-label">SPREAD:</span>
                      <span className={`detail-value ${getSpreadColor(item.spread)}`}>
                        {item.spread.toFixed(3)}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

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
              signals.map((signal, index) => (
                <div key={signal.id || index} className="signal-row">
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
                    <span className={`profit-value ${signal.netProfit > 0 ? 'positive' : 'negative'}`}>
                      NET PROFIT: {signal.netProfit > 0 ? '+' : ''}{signal.netProfit}%
                    </span>
                    <small className="neusd">${signal.netProfitInDollars.toFixed(2)}</small>
                  </div>
                  <div>
                    <button 
                      className="action-btn execute"
                      onClick={() => executeTrade(signal)}
                    >
                      EXECUTE
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;