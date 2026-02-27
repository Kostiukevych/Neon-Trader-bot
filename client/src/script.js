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
    prices: {}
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
        ru: { signal: 'СИГНАЛЬНЫЙ БОТ', trade: 'ТОРГОВЫЙ БОТ', charts: 'ГРАФИКИ', auth: 'АВТОРИЗАЦИЯ', menu: 'МЕНЮ', logout: 'ВЫХОД' },
        de: { signal: 'SIGNAL BOT', trade: 'HANDELS BOT', charts: 'DIAGRAMME', auth: 'AUTHENTIFIZIERUNG', menu: 'MENÜ', logout: 'ABMELDEN' },
        fr: { signal: 'BOT DE SIGNAL', trade: 'BOT DE TRADING', charts: 'GRAPHIQUES', auth: 'AUTHENTIFICATION', menu: 'MENU', logout: 'DÉCONNEXION' }
    };
    const t = translations[state.currentLang] || translations.en;
    
    document.querySelectorAll('[data-lang]').forEach(el => {
        const key = el.getAttribute('data-lang');
        if (t[key]) {
            el.textContent = t[key];
        }
    });
}

export function applyColors() {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', state.colors.primary);
    root.style.setProperty('--color-secondary', state.colors.secondary);
    
    document.querySelectorAll('.price-card, .cyber-sidebar, .auth-modal, .glass-card').forEach(el => {
        el.style.borderColor = state.colors.primary;
        el.style.boxShadow = `0 0 15px ${state.colors.primary}44`;
    });
}

window.applyColorPalette = function() {
    state.colors.primary = document.getElementById('color-primary').value;
    state.colors.secondary = document.getElementById('color-secondary').value;
    localStorage.setItem('colors', JSON.stringify(state.colors));
    applyColors();
    addLog('Colors updated', 'success');
};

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
        location.reload();
    }
};

export function initializeLegacyScript() {
    initLanguage();
    updateLanguageTexts();
    applyColors();
    
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser) {
        document.getElementById('auth-sidebar')?.classList.add('hidden');
        document.getElementById('main-sidebar')?.classList.remove('hidden');
    }

    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.onclick = () => sidebar.classList.toggle('active');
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
        // In a real app, update the chart iframe src here too
    };

    const socket = new WebSocket(`ws://${window.location.host}/ws`);
    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'ticker') {
            const grid = document.getElementById('prices-grid');
            if (grid && data.payload) {
                const price = parseFloat(data.payload.price).toFixed(2);
                grid.innerHTML = `<div class="price-card glass-card p-6 rounded-xl border-2" style="border-color: ${state.colors.primary}">
                    <div class="neon-text text-cyan-400 font-bold">${data.payload.pair}</div>
                    <div class="text-4xl font-black mt-2 text-white">$${price}</div>
                    <div class="text-[10px] text-slate-500 mt-4 tracking-widest">LIVE DATA FEED</div>
                </div>`;
            }
        }
    };
}
