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
          <button className="lang-btn active" data-lang="en">EN</button>
          <button className="lang-btn" data-lang="ru">RU</button>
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
              <div className="menu-section flex flex-col items-center gap-2 mb-6">
                  <div className="w-20 h-20 rounded-full border-2 border-cyan-400 overflow-hidden bg-slate-800 flex items-center justify-center shadow-[0_0_20px_rgba(0,255,255,0.4)]">
                      <img src="https://api.dicebear.com/7.x/pixel-art/svg?seed=cryptobot" alt="avatar" className="w-full h-full object-cover" />
                  </div>
                  <div className="text-cyan-400 font-bold text-xs tracking-tighter mt-1 neon-text">ACTIVE OPERATOR</div>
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
                  <h3 className="neon-text neon-pink">COLOR PALETTE</h3>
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

              <button className="holo-button logout-btn mt-auto" onClick={() => (window as any).logout()} data-lang="logout">LOGOUT</button>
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
              <h1 className="neon-text neon-blue" data-lang="signal">SIGNAL BOT</h1>
              <div className="pairs-carousel" id="pairs-carousel"></div>
              <div id="prices-grid" className="prices-grid"></div>
              <div className="spread-container">
                  <h2 className="neon-text neon-pink">MARKET ANALYSIS</h2>
                  <div id="spread-content"></div>
              </div>
          </div>

          <div id="charts-mode" className="mode-content">
              <h1 className="neon-text neon-pink" data-lang="charts">CHARTS</h1>
              <div className="chart-container glass-card p-4 rounded-xl mt-4" style={{ height: '400px' }}>
                  <iframe 
                    src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview_76d4d&symbol=BINANCE:BTCUSDT&interval=D&hidesidetoolbar=1&hidetoptoolbar=1&symboledit=1&saveimage=1&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=Etc%2FUTC&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=localhost&utm_medium=widget&utm_campaign=chart&utm_term=BINANCE%3ABTCUSDT"
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    allowTransparency={true}
                    scrolling="no"
                    allowFullScreen={true}
                  ></iframe>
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