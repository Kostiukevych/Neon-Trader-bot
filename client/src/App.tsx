import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './styles.css';

// Инициализируем сокет без жестко заданного URL
const socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
  timeout: 10000
});

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [marketPulse, setMarketPulse] = useState([]);
  const [signals, setSignals] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profitThreshold, setProfitThreshold] = useState(0.3);
  const [stats, setStats] = useState({ clients: 0, exchanges: 10 });
  const [isSignalBotActive, setIsSignalBotActive] = useState(false);
  const [isTradingBotActive, setIsTradingBotActive] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState('');
  const [apiKeys, setApiKeys] = useState({ key: '', secret: '', passphrase: '' });
  const [exchangeToggles, setExchangeToggles] = useState({});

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

    socket.on('market_pulse', (data) => {
      setMarketPulse(prev => [data, ...prev].slice(0, 50));
    });

    socket.on('signal', (data) => {
      setSignals(prev => [data, ...prev].slice(0, 100));
      addNotification(`📊 Сигнал: ${data.symbol} +${data.netProfit}%`, 'info');
    });

    socket.on('stats', (data) => {
      setStats(data);
    });

    socket.on('profitThreshold', (data) => {
      setProfitThreshold(data);
    });

    socket.on('status', (data) => {
      if (data.signalBot !== undefined) setIsSignalBotActive(data.signalBot);
      if (data.tradingBot !== undefined) setIsTradingBotActive(data.tradingBot);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('market_pulse');
      socket.off('signal');
      socket.off('stats');
      socket.off('profitThreshold');
      socket.off('status');
    };
  }, []);

  const addNotification = (message, type) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
    document.body.classList.toggle('menu-open', !menuOpen);
  };

  return (
    <div className="app">
      <div className={`menu-btn ${menuOpen ? 'active' : ''}`} onClick={toggleMenu}>
        <span></span>
        <span></span>
        <span></span>
      </div>

      <div className={`sidebar ${menuOpen ? 'active' : ''}`}>
        <div className="sidebar-header">
          <h2>⚡ НАСТРОЙКИ</h2>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-section">
            <h3>🔌 ПОДКЛЮЧЕНИЕ</h3>
            <div className="bot-toggle">
              <span>Статус:</span>
              <span style={{ color: isConnected ? '#00ff9d' : '#ff0040' }}>
                {isConnected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
        <span className="dot"></span>
        <span>{isConnected ? 'LIVE' : 'OFFLINE'}</span>
      </div>

      <div className="notifications-container">
        {notifications.map(n => (
          <div key={n.id} className={`notification ${n.type}`}>
            {n.message}
          </div>
        ))}
      </div>

      <header className="header">
        <h1 className="glow-text">NEON ARBITRAGE PRO</h1>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div className="stats-panel">
            <div className="stat-item">
              <span className="stat-label">Статус</span>
              <span className="stat-value">{isConnected ? '🟢' : '🔴'}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="signals-table">
          <div className="table-header">
            <div>СТАТУС</div>
            <div>ПОДКЛЮЧЕНИЕ</div>
          </div>
          <div className="signal-row">
            <div>Сервер:</div>
            <div>{isConnected ? '✅ ONLINE' : '❌ OFFLINE'}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
