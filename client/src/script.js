const state = {
    currentLang: localStorage.getItem('currentLang') || 'en',
    logs: [],
    currentUser: JSON.parse(localStorage.getItem('currentUser')) || null,
    colors: JSON.parse(localStorage.getItem('colors')) || {
        primary: '#00ffff',
        secondary: '#ff00ff',
        success: '#00ff00',
        danger: '#ff4444'
    },
    currentPair: 'BTCUSDT',
    signalBotEnabled: false,
    tradingBotEnabled: false,
    prices: {},
    chart: null,
    users: []
};

function addLog(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);
    const time = new Date().toLocaleTimeString();
    state.logs.push({ text: message, time, type });
    const container = document.getElementById('logs-container');
    if (container) {
        const entry = document.createElement('div');
        entry.className = `log-entry log-${type}`;
        entry.innerHTML = `<span class="log-time">[${time}]</span> ${message}`;
        container.prepend(entry);
    }
}

export function initLanguage() {
    const btns = document.querySelectorAll('.lang-btn');
    btns.forEach(btn => {
        btn.onclick = () => {
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.currentLang = btn.dataset.lang;
            localStorage.setItem('currentLang', state.currentLang);
            updateLanguageTexts();
            addLog(`Language changed to ${state.currentLang}`);
        };
    });
    
    const activeBtn = document.querySelector(`.lang-btn[data-lang="${state.currentLang}"]`);
    if (activeBtn) {
        btns.forEach(b => b.classList.remove('active'));
        activeBtn.classList.add('active');
    }
}

export function updateLanguageTexts() {
    const translations = {
        en: { signal: 'SIGNAL BOT', trade: 'TRADING BOT', charts: 'CHARTS', auth: 'AUTHENTICATION', menu: 'MENU', logout: 'LOGOUT' },
        ua: { signal: 'СИГНАЛЬНИЙ', trade: 'ТОРГОВИЙ', charts: 'ГРАФІКИ', auth: 'АВТЕНТИФІКАЦІЯ', menu: 'МЕНЮ', logout: 'ВИХІД' },
        de: { signal: 'SIGNAL', trade: 'HANDEL', charts: 'CHARTS', auth: 'AUTHENTIFIZIERUNG', menu: 'MENÜ', logout: 'ABMELDEN' },
        fr: { signal: 'SIGNAL', trade: 'TRADING', charts: 'GRAPHIQUES', auth: 'AUTHENTIFICATION', menu: 'MENU', logout: 'DÉCONNEXION' }
    };
    const t = translations[state.currentLang] || translations.en;
    
    document.querySelectorAll('[data-lang]').forEach(el => {
        const key = el.getAttribute('data-lang');
        if (t[key]) el.textContent = t[key];
    });
}

export function applyColors() {
    const root = document.documentElement;
    const savedBorderColor = localStorage.getItem('borderColor') || state.colors.primary;
    root.style.setProperty('--color-primary', state.colors.primary);
    root.style.setProperty('--color-secondary', state.colors.secondary);
    root.style.setProperty('--border-color', savedBorderColor);
    
    document.querySelectorAll('.price-card, .cyber-sidebar, .auth-modal, .glass-card').forEach(el => {
        el.style.borderColor = savedBorderColor;
        el.style.boxShadow = `0 0 15px ${savedBorderColor}44`;
    });
}

window.applyColorPalette = function() {
    state.colors.primary = document.getElementById('color-primary').value;
    state.colors.secondary = document.getElementById('color-secondary').value;
    localStorage.setItem('colors', JSON.stringify(state.colors));
    applyColors();
    addLog('Colors updated', 'success');
};

window.setBorderColor = (color, element) => {
    document.querySelectorAll('.color-oval').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    document.documentElement.style.setProperty('--border-color', color);
    localStorage.setItem('borderColor', color);
    applyColors();
    addLog(`Border color changed`);
};

function loadSavedColor() {
    const savedColor = localStorage.getItem('borderColor');
    if (savedColor) {
        document.documentElement.style.setProperty('--border-color', savedColor);
        document.querySelectorAll('.color-oval').forEach(el => {
            if (el.style.backgroundColor === savedColor) {
                el.classList.add('active');
            }
        });
    }
}

window.logout = function() {
    state.currentUser = null;
    localStorage.removeItem('currentUser');
    addLog('Logged out', 'info');
    location.reload();
};

window.showAuthModal = function() {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('active');
};

window.login = function() {
    const username = document.getElementById('login-username').value;
    if (username) {
        state.currentUser = { username };
        localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
        updateAuthUI();
        location.reload();
    }
};

function updateAuthUI() {
    if (state.currentUser) {
        document.getElementById('auth-sidebar')?.classList.add('hidden');
        document.getElementById('profileSection')?.classList.remove('hidden');
        
        const profileName = document.getElementById('profileName');
        const authStatus = document.getElementById('authStatus');
        if (profileName) profileName.textContent = state.currentUser.username;
        if (authStatus) authStatus.textContent = `Welcome, ${state.currentUser.username}`;
        
        const avatarImage = document.getElementById('avatarImage');
        const avatarPlaceholder = document.getElementById('avatarPlaceholder');
        if (avatarImage && avatarPlaceholder) {
            avatarPlaceholder.style.display = 'none';
            avatarImage.style.display = 'block';
            avatarImage.src = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${state.currentUser.username}`;
        }
    } else {
        document.getElementById('auth-sidebar')?.classList.remove('hidden');
        document.getElementById('profileSection')?.classList.add('hidden');
        const authStatus = document.getElementById('authStatus');
        if (authStatus) authStatus.textContent = '';
        
        const avatarPlaceholder = document.getElementById('avatarPlaceholder');
        const avatarImage = document.getElementById('avatarImage');
        if (avatarPlaceholder) avatarPlaceholder.style.display = 'flex';
        if (avatarImage) avatarImage.style.display = 'none';
    }
}

window.saveApiKeys = async function() {
    const exchange = document.getElementById('api-exchange-select').value;
    const apiKey = document.getElementById('api-key').value;
    const apiSecret = document.getElementById('api-secret').value;
    
    if (!apiKey || !apiSecret) {
        alert('Please enter API Key and Secret');
        return;
    }

    const apiKeys = JSON.parse(localStorage.getItem('apiKeys')) || {};
    apiKeys[exchange] = { key: apiKey, secret: apiSecret };
    localStorage.setItem('apiKeys', JSON.stringify(apiKeys));
    addLog('API Keys saved locally', 'success');
};

function executeTrade(trade) {
    const apiKeys = JSON.parse(localStorage.getItem('apiKeys')) || {};
    const hasApiKeys = Object.values(apiKeys).some(k => k.key && k.secret);
    
    if (!hasApiKeys) {
        addLog('⚠️ Cannot trade: No API keys configured', 'error');
        return;
    }

    const spreadContent = document.getElementById('spread-content');
    const time = new Date().toLocaleTimeString();
    const html = `
        <div style="border:1px solid #0f0; padding:10px; margin:5px; border-radius:5px; background: rgba(0,255,0,0.1);">
            <div style="color:#0f0;">✓ EXECUTED at ${time}</div>
            <div>${trade.buy} → ${trade.sell}</div>
            <div>Profit: <span style="color:#0f0;">$${trade.profit.toFixed(2)}</span></div>
        </div>
    `;
    if (spreadContent) spreadContent.innerHTML = html + spreadContent.innerHTML;
    addLog(`Trade executed: ${trade.buy}→${trade.sell} $${trade.profit.toFixed(2)}`);
    sendTradeLog(trade.buy, trade.sell, trade.buyPrice, trade.sellPrice, trade.volume, true);
}

async function sendTradeLog(buyExchange, sellExchange, buyPrice, sellPrice, volume, success) {
    try {
        await fetch('/api/log-trade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ buyExchange, sellExchange, buyPrice, sellPrice, volume, success })
        });
    } catch (err) {
        console.error('Error logging trade:', err);
    }
}

function calculateSpreads() {
    const volume = parseFloat(document.getElementById('volume').value) || 200;
    const spreads = [];
    const EXCHANGES_LIST = [
        { name: 'Binance', price: state.prices[state.currentPair]?.price || 0, enabled: true, color: '#f3ba2f' },
        { name: 'Bybit', price: (state.prices[state.currentPair]?.price || 0) * 1.002, enabled: true, color: '#f0b90b' },
        { name: 'OKX', price: (state.prices[state.currentPair]?.price || 0) * 0.998, enabled: true, color: '#fff' }
    ];

    const enabled = EXCHANGES_LIST.filter(ex => ex.enabled && ex.price > 0);
    if (enabled.length < 2) return;

    for (let i = 0; i < enabled.length; i++) {
        for (let j = 0; j < enabled.length; j++) {
            if (i === j) continue;
            const buyEx = enabled[i];
            const sellEx = enabled[j];
            const spread = ((sellEx.price - buyEx.price) / buyEx.price) * 100;
            const profit = (volume * (spread / 100));
            
            if (spread > 0) {
                spreads.push({
                    buy: buyEx.name, buyPrice: buyEx.price, buyColor: buyEx.color,
                    sell: sellEx.name, sellPrice: sellEx.price, sellColor: sellEx.color,
                    spread, volume, profit
                });
            }
        }
    }

    const table = document.getElementById('spread-content');
    if (!table) return;

    if (spreads.length === 0) {
        table.innerHTML = '<div style="text-align: center; padding: 20px; color: #666;">No spreads found</div>';
        return;
    }

    spreads.sort((a, b) => b.spread - a.spread);

    let html = '<table class="w-full text-xs text-left border-collapse">';
    html += '<tr class="border-b border-white/10 opacity-50"><th class="p-2">Buy</th><th class="p-2">Price</th><th class="p-2">Sell</th><th class="p-2">Price</th><th class="p-2">Spread %</th><th class="p-2">Profit</th></tr>';

    spreads.slice(0, 10).forEach(s => {
        html += '<tr class="border-b border-white/5 hover:bg-white/5 transition-colors">';
        html += `<td class="p-2 font-bold" style="color:${s.buyColor};">${s.buy}</td>`;
        html += `<td class="p-2 text-white/80">$${s.buyPrice.toFixed(2)}</td>`;
        html += `<td class="p-2 font-bold" style="color:${s.sellColor};">${s.sell}</td>`;
        html += `<td class="p-2 text-white/80">$${s.sellPrice.toFixed(2)}</td>`;
        html += `<td class="p-2 text-cyan-400 font-mono">${s.spread.toFixed(2)}%</td>`;
        html += `<td class="p-2 ${s.profit > 0 ? 'text-green-400' : 'text-red-400'} font-bold">$${s.profit.toFixed(2)}</td>`;
        html += '</tr>';
    });
    html += '</table>';
    table.innerHTML = html;
}

function updateChart() {
    const canvas = document.getElementById('chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (state.chart) state.chart.destroy();

    const prices = Object.values(state.prices)
        .filter(p => p && p.price > 0)
        .map(p => p.price);
    
    const currentPrice = prices.length > 0 
        ? prices.reduce((a, b) => a + b, 0) / prices.length 
        : 67000;

    const generateData = () => {
        const data = [];
        let price = currentPrice;
        const now = Date.now();
        const interval = document.getElementById('chartInterval')?.value || '1m';
        const minutes = interval === '1m' ? 1 : interval === '5m' ? 5 : interval === '15m' ? 15 : 60;
        
        for (let i = 30; i >= 0; i--) {
            const time = now - i * minutes * 60 * 1000;
            const volatility = 0.001;
            const change = (Math.random() - 0.5) * price * volatility;
            const open = price;
            const close = price + change;
            const high = Math.max(open, close) + Math.random() * price * 0.0005;
            const low = Math.min(open, close) - Math.random() * price * 0.0005;
            
            data.push({ x: time, o: open, h: high, l: low, c: close });
            price = close;
        }
        return data;
    };

    if (window.Chart) {
        state.chart = new window.Chart(ctx, {
            type: 'candlestick',
            data: {
                datasets: [{
                    label: state.currentPair,
                    data: generateData(),
                    color: { up: '#00ff00', down: '#ff4444' }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { type: 'time', time: { unit: 'minute' } },
                    y: { ticks: { callback: v => '$' + v.toFixed(2) } }
                }
            }
        });
    }
}

export function initializeLegacyScript() {
    initLanguage();
    updateLanguageTexts();
    applyColors();
    loadSavedColor();
    updateAuthUI();
    
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.onclick = () => sidebar.classList.toggle('active');
    }

    const chartInterval = document.getElementById('chartInterval');
    if (chartInterval) {
        chartInterval.onchange = () => updateChart();
    }
    
    const pairsCarousel = document.getElementById('pairs-carousel');
    if (pairsCarousel) {
        const PAIRS = [
            { symbol: 'BTCUSDT', name: 'BTC/USDT' },
            { symbol: 'ETHUSDT', name: 'ETH/USDT' },
            { symbol: 'SOLUSDT', name: 'SOL/USDT' },
            { symbol: 'BNBUSDT', name: 'BNB/USDT' },
            { symbol: 'DOTUSDT', name: 'DOT/USDT' }
        ];
        pairsCarousel.innerHTML = PAIRS.map(p => `
            <div class="pair-chip ${p.symbol === state.currentPair ? 'active' : ''}" 
                 onclick="window.switchPair('${p.symbol}')">${p.name}</div>
        `).join('');
    }

    window.switchPair = (symbol) => {
        state.currentPair = symbol;
        document.querySelectorAll('.pair-chip').forEach(c => c.classList.remove('active'));
        addLog(`Switched to ${symbol}`);
        updateChart();
    };

    const socket = new WebSocket(`ws://${window.location.host}/ws`);
    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'ticker') {
            const grid = document.getElementById('prices-grid');
            if (grid && data.payload) {
                state.prices[data.payload.pair] = { price: parseFloat(data.payload.price) };
                const price = parseFloat(data.payload.price).toFixed(2);
                grid.innerHTML = `<div class="price-card glass-card p-6 rounded-xl border-2" style="border-color: var(--border-color, var(--color-primary))">
                    <div class="neon-text text-cyan-400 font-bold">${data.payload.pair}</div>
                    <div class="text-4xl font-black mt-2 text-white">$${price}</div>
                    <div class="text-[10px] text-slate-500 mt-4 tracking-widest">LIVE DATA FEED</div>
                </div>`;
                calculateSpreads();
                if (!state.chart) updateChart();
            }
        }
    };
}
