import React, { useEffect } from 'react';
import './style.css';

const isPaid = true;

function App() {
  useEffect(() => {
    if (isPaid) {
      // Import the script directly as a module to ensure it runs in the Vite environment
      import('./script.js').then(module => {
        if (module.initializeLegacyScript) {
          module.initializeLegacyScript();
        }
      }).catch(err => {
        console.error('Failed to load legacy script:', err);
      });
    }
  }, []);

  if (!isPaid) {
    return (
      <div style={{
        backgroundColor: '#000',
        color: '#ff003c',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '2rem',
        textAlign: 'center',
        border: '5px solid #ff003c',
        textShadow: '0 0 10px #ff003c'
      }}>
        ДОСТУП ОГРАНИЧЕН. ТРЕБУЕТСЯ ПОДПИСКА
      </div>
    );
  }

  return (
    <>
      {/* Animated background */}
      <div className="cyber-grid"></div>
      <div className="glow-orb"></div>
      <div className="glow-orb"></div>

      {/* Language selector */}
      <div className="lang-selector">
          <button className="lang-btn active" data-lang="en" onClick={() => (window as any).switchLanguage('en')}>EN</button>
          <button className="lang-btn" data-lang="ru" onClick={() => (window as any).switchLanguage('ru')}>RU</button>
          <button className="lang-btn" data-lang="fr" onClick={() => (window as any).switchLanguage('fr')}>FR</button>
          <button className="lang-btn" data-lang="de" onClick={() => (window as any).switchLanguage('de')}>DE</button>
      </div>

      {/* Menu button */}
      <div className="menu-btn" id="menu-toggle">
          <span></span>
          <span></span>
          <span></span>
      </div>

      {/* Sidebar */}
      <div className="cyber-sidebar" id="sidebar">
          <div className="sidebar-content" id="auth-sidebar">
              <h2 className="neon-text neon-blue" data-lang="en">🔐 AUTHENTICATION</h2>
              <h2 className="neon-text neon-blue" data-lang="ru">🔐 АВТОРИЗАЦИЯ</h2>
              <h2 className="neon-text neon-blue" data-lang="fr">🔐 AUTHENTIFICATION</h2>
              <h2 className="neon-text neon-blue" data-lang="de">🔐 AUTHENTIFIZIERUNG</h2>

              <button className="holo-button" onClick={() => (window as any).showAuthModal()} data-lang="en">LOGIN / REGISTER</button>
              <button className="holo-button" onClick={() => (window as any).showAuthModal()} data-lang="ru">ВОЙТИ / РЕГИСТРАЦИЯ</button>
              <button className="holo-button" onClick={() => (window as any).showAuthModal()} data-lang="fr">CONNEXION / INSCRIPTION</button>
              <button className="holo-button" onClick={() => (window as any).showAuthModal()} data-lang="de">ANMELDEN / REGISTRIEREN</button>
          </div>

          <div className="sidebar-content hidden" id="main-sidebar">
              <h2 className="neon-text neon-blue" data-lang="en">MENU</h2>
              <h2 className="neon-text neon-blue" data-lang="ru">МЕНЮ</h2>
              <h2 className="neon-text neon-blue" data-lang="fr">MENU</h2>
              <h2 className="neon-text neon-blue" data-lang="de">MENÜ</h2>

              <div className="menu-section flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-full border-2 border-cyan-400 overflow-hidden bg-slate-800 flex items-center justify-center">
                      <span className="text-2xl text-cyan-400">👤</span>
                  </div>
                  <h3 className="neon-text neon-pink" data-lang="en">🤖 BOT MODES</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">🤖 РЕЖИМЫ БОТА</h3>
                  {/* ... rest of menu-section ... */}

                  <div className="bot-toggle-container">
                      <span className="bot-label" data-lang="en">Signal Bot</span>
                      <span className="bot-label" data-lang="ru">Сигнальный бот</span>
                      <div className="toggle-switch" id="signal-bot-toggle">
                          <div className="toggle-track">
                              <span className="toggle-text on-text">ON</span>
                              <span className="toggle-text off-text">OFF</span>
                              <div className="toggle-handle"></div>
                          </div>
                      </div>
                  </div>

                  <div className="bot-toggle-container">
                      <span className="bot-label" data-lang="en">Trading Bot</span>
                      <span className="bot-label" data-lang="ru">Торговый бот</span>
                      <div className="toggle-switch" id="trading-bot-toggle">
                          <div className="toggle-track">
                              <span className="toggle-text on-text">ON</span>
                              <span className="toggle-text off-text">OFF</span>
                              <div className="toggle-handle"></div>
                          </div>
                      </div>
                  </div>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink" data-lang="en">🎨 COLOR PALETTE</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">🎨 ЦВЕТОВАЯ ПАЛИТРА</h3>
                  <button className="holo-button" onClick={() => (window as any).openColorPalette()} data-lang="en">CUSTOMIZE COLORS</button>
                  <button className="holo-button" onClick={() => (window as any).openColorPalette()} data-lang="ru">НАСТРОИТЬ ЦВЕТА</button>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink" data-lang="en">🎨 BACKGROUND</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">🎨 ФОН</h3>
                  <input type="file" id="bg-upload" accept="image/*" />
                  <button className="holo-button" onClick={() => (window as any).resetBackground()}>RESET</button>
              </div>

              <div className="menu-section">
                  <label className="neon-text neon-blue" data-lang="en">UI OPACITY</label>
                  <label className="neon-text neon-blue" data-lang="ru">ПРОЗРАЧНОСТЬ</label>
                  <input type="range" id="opacity-slider" min="0" max="100" defaultValue="100" />
                  <div className="opacity-values">
                      <span>0%</span>
                      <span id="opacity-value">100%</span>
                  </div>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink" data-lang="en">🏦 EXCHANGES</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">🏦 БИРЖИ</h3>
                  <div id="exchanges-list"></div>
              </div>

              <button className="holo-button logout-btn" onClick={() => (window as any).logout()} data-lang="en">🚪 LOGOUT</button>
              <button className="holo-button logout-btn" onClick={() => (window as any).logout()} data-lang="ru">🚪 ВЫЙТИ</button>
          </div>
      </div>

      {/* Auth Modal */}
      <div className="auth-modal" id="auth-modal">
          <div className="auth-tabs">
              <div className="auth-tab active" onClick={() => (window as any).switchAuthTab('login')} data-lang="en">LOGIN</div>
              <div className="auth-tab" onClick={() => (window as any).switchAuthTab('register')} data-lang="en">REGISTER</div>
          </div>

          <div id="login-form" className="auth-form active">
              <input type="text" className="auth-input" id="login-username" placeholder="Username" />
              <input type="password" className="auth-input" id="login-password" placeholder="Password" />
              <button className="holo-button" onClick={() => (window as any).login()}>LOGIN</button>
          </div>

          <div id="register-form" className="auth-form">
              <input type="email" className="auth-input" id="reg-email" placeholder="Email" />
              <input type="text" className="auth-input" id="reg-username" placeholder="Username" />
              <input type="password" className="auth-input" id="reg-password" placeholder="Password" />
              <input type="password" className="auth-input" id="reg-confirm" placeholder="Confirm Password" />
              <button className="holo-button" onClick={() => (window as any).register()}>REGISTER</button>
          </div>
      </div>

      {/* Color Palette Modal */}
      <div className="color-modal" id="color-modal">
          <h2 className="neon-text neon-blue" data-lang="en">🎨 COLOR PALETTE</h2>
          <h2 className="neon-text neon-blue" data-lang="ru">🎨 ЦВЕТОВАЯ ПАЛИТРА</h2>

          <div className="color-grid">
              <div className="color-item">
                  <label>Primary</label>
                  <input type="color" id="color-primary" defaultValue="#00ffff" />
              </div>
              <div className="color-item">
                  <label>Secondary</label>
                  <input type="color" id="color-secondary" defaultValue="#ff00ff" />
              </div>
              <div className="color-item">
                  <label>Success</label>
                  <input type="color" id="color-success" defaultValue="#00ff00" />
              </div>
              <div className="color-item">
                  <label>Danger</label>
                  <input type="color" id="color-danger" defaultValue="#ff4444" />
              </div>
              <div className="color-item">
                  <label>Warning</label>
                  <input type="color" id="color-warning" defaultValue="#ffaa00" />
              </div>
              <div className="color-item">
                  <label>Info</label>
                  <input type="color" id="color-info" defaultValue="#00ccff" />
              </div>
          </div>

          <div className="color-actions">
              <button className="holo-button" onClick={() => (window as any).applyColorPalette()} data-lang="en">APPLY</button>
              <button className="holo-button" onClick={() => (window as any).resetColorPalette()} data-lang="en">RESET</button>
              <button className="holo-button" onClick={() => (window as any).closeColorPalette()} data-lang="en">CLOSE</button>
          </div>
      </div>

      {/* Main Content */}
      <div className="main-container">
          <div className="status-bar">
              <div className="status-indicator">
                  <span id="status-dot"></span>
                  <span id="status-text">OFFLINE</span>
              </div>
          </div>

          <div id="signal-mode" className="mode-content">
              <h1 className="neon-text neon-blue" data-lang="en">📡 SIGNAL BOT</h1>
              <h1 className="neon-text neon-blue" data-lang="ru">📡 СИГНАЛЬНЫЙ БОТ</h1>

              <div className="pairs-carousel" id="pairs-carousel"></div>

              <div className="volume-control">
                  <label className="neon-text" data-lang="en">VOLUME (USDT)</label>
                  <label className="neon-text" data-lang="ru">ОБЪЕМ (USDT)</label>
                  <input type="number" id="trade-volume" defaultValue="200" min="10" max="10000" step="10" />
              </div>

              <div id="prices-grid" className="prices-grid"></div>

              <div className="spread-container">
                  <h2 className="neon-text neon-pink" data-lang="en">📊 SPREAD OPPORTUNITIES</h2>
                  <h2 className="neon-text neon-pink" data-lang="ru">📊 ВОЗМОЖНОСТИ СПРЕДА</h2>
                  <div id="spread-content"></div>
              </div>
          </div>

          <div id="trade-mode" className="mode-content hidden">
              <h1 className="neon-text neon-green" data-lang="en">🤖 TRADING BOT</h1>
              <h1 className="neon-text neon-green" data-lang="ru">🤖 ТОРГОВЫЙ БОТ</h1>

              <div className="api-section">
                  <h3 className="neon-text neon-blue" data-lang="en">🔑 API CONFIGURATION</h3>
                  <h3 className="neon-text neon-blue" data-lang="ru">🔑 НАСТРОЙКА API</h3>

                  <select id="api-exchange-select" className="api-select">
                      <option value="bybit">Bybit</option>
                      <option value="mexc">MEXC</option>
                      <option value="coinbase">Coinbase</option>
                      <option value="huobi">Huobi</option>
                      <option value="gate">Gate.io</option>
                      <option value="kucoin">KuCoin</option>
                      <option value="kraken">Kraken</option>
                      <option value="okx">OKX</option>
                  </select>

                  <div className="api-fields">
                      <input type="text" className="api-input" id="api-key" placeholder="API Key" />
                      <input type="password" className="api-input" id="api-secret" placeholder="API Secret" />
                      <input type="text" className="api-input" id="api-passphrase" placeholder="Passphrase (OKX/KuCoin)" />

                      <select id="api-environment" className="api-input">
                          <option value="mainnet">Mainnet</option>
                          <option value="testnet">Testnet / Demo</option>
                      </select>

                      <input type="text" className="api-input" id="api-base-url" placeholder="Base URL (optional)" />

                      <button className="holo-button" onClick={() => (window as any).saveApiKeys()}>SAVE KEYS</button>
                  </div>

                  <div id="saved-keys-list" className="saved-keys"></div>
              </div>

              <div className="orderbook-section">
                  <h3 className="neon-text neon-pink" data-lang="en">📚 ORDER BOOK DEPTH</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">📚 ГЛУБИНА РЫНКА</h3>
                  <div id="orderbook-content" className="orderbook-content"></div>
              </div>

              <div id="balances-section" className="balances-section hidden">
                  <h3 className="neon-text neon-blue" data-lang="en">💰 BALANCES</h3>
                  <h3 className="neon-text neon-blue" data-lang="ru">💰 БАЛАНСЫ</h3>
                  <div id="exchange-balances" className="balances-grid"></div>
              </div>

              <div className="history-section">
                  <h3 className="neon-text neon-pink" data-lang="en">📜 TRADE HISTORY</h3>
                  <h3 className="neon-text neon-pink" data-lang="ru">📜 ИСТОРИЯ</h3>
                  <div id="trade-history" className="history-table"></div>
              </div>
          </div>

          <div id="charts-mode" className="mode-content hidden">
              <h1 className="neon-text neon-pink" data-lang="en">📈 CHARTS</h1>
              <h1 className="neon-text neon-pink" data-lang="ru">📈 ГРАФИКИ</h1>

              <div className="chart-controls">
                  <select id="chart-pair" className="chart-select"></select>
                  <select id="chart-interval" className="chart-select">
                      <option value="1m">1m</option>
                      <option value="5m">5m</option>
                      <option value="15m">15m</option>
                      <option value="1h">1h</option>
                      <option value="4h">4h</option>
                      <option value="1d">1d</option>
                  </select>
              </div>

              <div className="chart-container" id="chart-container">
                  <canvas id="candlestick-chart"></canvas>
              </div>
          </div>
      </div>

      <div className="logs-modal" id="logs-modal">
          <div className="logs-header">
              <h2 className="neon-text neon-blue" data-lang="en">📋 TRADE LOGS</h2>
              <h2 className="neon-text neon-blue" data-lang="ru">📋 ЛОГИ СДЕЛОК</h2>
              <button className="holo-button" onClick={() => (window as any).closeLogs()}>✕</button>
          </div>
          <div id="logs-container" className="logs-container"></div>
          <div className="logs-actions">
              <button className="holo-button" onClick={() => (window as any).exportLogs('json')}>JSON</button>
              <button className="holo-button" onClick={() => (window as any).exportLogs('csv')}>CSV</button>
              <button className="holo-button" onClick={() => (window as any).exportLogs('txt')}>TXT</button>
              <button className="holo-button" onClick={() => (window as any).clearLogs()}>CLEAR</button>
          </div>
      </div>
    </>
  );
}

export default App;