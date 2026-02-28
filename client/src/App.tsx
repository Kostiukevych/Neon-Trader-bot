import React, { useEffect } from 'react';
import './style.css';

const isPaid = true;

function App() {
  useEffect(() => {
    if (isPaid) {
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
      <div className="cyber-grid"></div>
      <div className="glow-orb"></div>
      <div className="glow-orb"></div>

      <div className="lang-selector">
          <button className="lang-btn" data-lang="en">EN</button>
          <button className="lang-btn" data-lang="ua">UA</button>
          <button className="lang-btn" data-lang="fr">FR</button>
          <button className="lang-btn" data-lang="de">DE</button>
      </div>

      <div className="menu-btn" id="menu-toggle">
          <span></span>
          <span></span>
          <span></span>
      </div>

      <div className="cyber-sidebar" id="sidebar">
          <div className="sidebar-content" id="auth-sidebar">
              <h2 className="neon-text neon-blue" data-lang="auth">AUTHENTICATION</h2>
              <button className="holo-button" onClick={() => (window as any).showAuthModal()}>LOGIN / REGISTER</button>
          </div>

          <div className="sidebar-content hidden" id="main-sidebar">
              <div className="menu-section flex flex-col items-center gap-2 mb-6" id="profileSection">
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(45deg, var(--color-primary), var(--color-secondary))', margin: '0 auto', overflow: 'hidden', position: 'relative' }} id="avatarContainer">
                      <div id="avatarPlaceholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>👤</div>
                      <img id="avatarImage" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'none' }} alt="avatar" />
                  </div>
                  <h3 id="profileName" className="text-cyan-400 font-bold text-xs tracking-tighter mt-1 neon-text"></h3>
                  <div className="text-[10px] text-cyan-400 opacity-50 tracking-widest" id="authStatus"></div>
                  <div className="flex gap-2 mt-4 w-full">
                    <button className="holo-button text-[10px] py-1 flex-1" onClick={() => (window as any).logout()} data-lang="logout">LOGOUT</button>
                  </div>
              </div>

              <h2 className="neon-text neon-blue" data-lang="menu">MENU</h2>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink" data-lang="signal">SIGNAL BOT</h3>
                  <div className="bot-toggle-container">
                      <span className="bot-label">Status</span>
                      <div className="toggle-switch" id="signal-bot-toggle">
                          <div className="toggle-track">
                              <span className="toggle-text on-text">ON</span>
                              <span className="toggle-text off-text">OFF</span>
                              <div className="toggle-handle"></div>
                          </div>
                      </div>
                  </div>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink">TRADING BOT</h3>
                  <div className="bot-toggle-container">
                      <span className="bot-label">Status</span>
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
                  <h3 className="neon-text neon-blue">API MANAGEMENT</h3>
                  <select id="exNameDropdown" className="auth-input mb-2">
                      <option value="">Select Exchange</option>
                      <option value="binance">Binance</option>
                      <option value="bybit">Bybit</option>
                      <option value="okx">OKX</option>
                      <option value="huobi">Huobi</option>
                      <option value="mexc">MEXC</option>
                      <option value="gateio">Gate.io</option>
                      <option value="kucoin">KuCoin</option>
                      <option value="kraken">Kraken</option>
                      <option value="bitget">Bitget</option>
                      <option value="coinbase">Coinbase</option>
                  </select>
                  <div id="apiFields" className="hidden">
                      <input type="password" placeholder="API KEY" id="apiKey" className="auth-input" />
                      <input type="password" placeholder="API SECRET" id="apiSecret" className="auth-input" />
                      <input type="password" placeholder="Passphrase (optional)" id="apiPassphrase" className="auth-input" />
                      <button className="holo-button w-full mt-2" id="saveKeyBtn">SAVE KEY</button>
                  </div>
                  <div id="keysList" className="mt-4 text-[10px] text-cyan-400 opacity-70"></div>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink">COLOR PALETTE</h3>
                  <div className="flex gap-2 mb-4">
                    <div className="color-oval w-6 h-6 rounded-full border border-white/20 cursor-pointer" style={{ backgroundColor: '#00ffff' }} onClick={(e) => (window as any).setBorderColor('#00ffff', e.currentTarget)}></div>
                    <div className="color-oval w-6 h-6 rounded-full border border-white/20 cursor-pointer" style={{ backgroundColor: '#ff00ff' }} onClick={(e) => (window as any).setBorderColor('#ff00ff', e.currentTarget)}></div>
                    <div className="color-oval w-6 h-6 rounded-full border border-white/20 cursor-pointer" style={{ backgroundColor: '#00ff00' }} onClick={(e) => (window as any).setBorderColor('#00ff00', e.currentTarget)}></div>
                  </div>
                  <button className="holo-button" onClick={() => (window as any).openColorPalette()}>CUSTOMIZE</button>
              </div>

              <div className="menu-section">
                  <h3 className="neon-text neon-pink">UI SETTINGS</h3>
                  <input type="range" id="opacity-slider" min="0" max="100" defaultValue="100" />
                  <div className="opacity-values">
                      <span>0%</span>
                      <span id="opacity-value">100%</span>
                  </div>
              </div>
          </div>
      </div>

      <div className="auth-modal" id="auth-modal">
          <div className="auth-tabs">
              <div className="auth-tab active" onClick={() => (window as any).switchAuthTab('login')}>LOGIN</div>
              <div className="auth-tab" onClick={() => (window as any).switchAuthTab('register')}>REGISTER</div>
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

      <div className="color-modal" id="color-modal">
          <h2 className="neon-text neon-blue">COLOR PALETTE</h2>
          <div className="color-grid">
              <div className="color-item">
                  <label>Primary</label>
                  <input type="color" id="color-primary" defaultValue="#00ffff" />
              </div>
              <div className="color-item">
                  <label>Secondary</label>
                  <input type="color" id="color-secondary" defaultValue="#ff00ff" />
              </div>
          </div>
          <div className="color-actions">
              <button className="holo-button" onClick={() => (window as any).applyColorPalette()}>APPLY</button>
              <button className="holo-button" onClick={() => (window as any).closeColorPalette()}>CLOSE</button>
          </div>
      </div>

      <div className="main-container">
          <div className="status-bar">
              <div className="status-indicator">
                  <span id="status-dot"></span>
                  <span id="status-text">OFFLINE</span>
              </div>
          </div>

          <div id="signal-mode" className="mode-content">
              <div className="flex justify-between items-center">
                  <h1 className="neon-text neon-blue" data-lang="signal">SIGNAL BOT</h1>
                  <div className="flex gap-4">
                      <button className="holo-button text-xs py-1 px-4 active" onClick={() => (window as any).switchMode('signal')}>SIGNALS</button>
                      <button className="holo-button text-xs py-1 px-4" onClick={() => (window as any).switchMode('trading')}>TRADING</button>
                  </div>
              </div>
              <div id="live-data-stream" className="glass-card p-2 my-4 h-24 overflow-y-auto font-mono text-[10px] text-cyan-400 border border-cyan-400/30">
                  <div>Waiting for price stream...</div>
              </div>
              <div className="pairs-carousel" id="pairs-carousel"></div>
              <div className="volume-control my-4 flex items-center">
                  <label className="neon-text text-xs whitespace-nowrap mr-4">VOLUME (USDT)</label>
                  <input type="number" id="volume" defaultValue="200" className="auth-input w-32 mb-0" />
              </div>
              <div id="prices-grid" className="prices-grid"></div>
              <div className="spread-container mt-8">
                  <h2 className="neon-text neon-pink">MARKET ANALYSIS</h2>
                  <div id="spread-content" className="glass-card p-4 rounded-xl min-h-[100px] overflow-x-auto"></div>
              </div>
          </div>

          <div id="charts-mode" className="mode-content mt-8">
              <h1 className="neon-text neon-pink" data-lang="charts">CHARTS</h1>
              <div className="chart-controls flex gap-4 my-4">
                  <select id="chartInterval" className="auth-input w-32 py-1">
                      <option value="1m">1m</option>
                      <option value="5m">5m</option>
                      <option value="15m">15m</option>
                      <option value="1h">1h</option>
                  </select>
              </div>
              <div className="chart-container glass-card p-4 rounded-xl" style={{ height: '400px' }}>
                  <canvas id="chart"></canvas>
              </div>
          </div>
      </div>

      <div className="logs-modal" id="logs-modal">
          <div className="logs-header">
              <h2 className="neon-text neon-blue">TRADE LOGS</h2>
              <button className="holo-button" onClick={() => (window as any).closeLogs()}>✕</button>
          </div>
          <div id="logs-container" className="logs-container"></div>
      </div>
    </>
  );
}

export default App;