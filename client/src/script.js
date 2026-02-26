// Exchange configurations with fees
const EXCHANGES = [
    { 
        id: 'bybit', 
        name: 'Bybit', 
        color: '#00ffff', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'mexc', 
        name: 'MEXC', 
        color: '#ff00ff', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'coinbase', 
        name: 'Coinbase', 
        color: '#00ff9d', 
        enabled: true, 
        tradeFee: 0.0015,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'huobi', 
        name: 'Huobi', 
        color: '#ffaa00', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'gate', 
        name: 'Gate.io', 
        color: '#ff66cc', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'kucoin', 
        name: 'KuCoin', 
        color: '#00ccff', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'kraken', 
        name: 'Kraken', 
        color: '#ff4444', 
        enabled: true, 
        tradeFee: 0.0016,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    },
    { 
        id: 'okx', 
        name: 'OKX', 
        color: '#44ff44', 
        enabled: true, 
        tradeFee: 0.001,
        apiKeys: { key: '', secret: '', passphrase: '', environment: 'mainnet', baseUrl: '' }
    }
];

// Trading pairs
const PAIRS = [
    { symbol: 'BTCUSDT', name: 'BTC/USDT' },
    { symbol: 'ETHUSDT', name: 'ETH/USDT' },
    { symbol: 'BNBUSDT', name: 'BNB/USDT' },
    { symbol: 'SOLUSDT', name: 'SOL/USDT' },
    { symbol: 'ADAUSDT', name: 'ADA/USDT' }
];

// Users database
let users = JSON.parse(localStorage.getItem('neonUsers')) || [];

// Add demo user
if (users.length === 0) {
    users.push({ email: 'demo@neon.com', username: 'demo', password: 'demo123' });
    localStorage.setItem('neonUsers', JSON.stringify(users));
}

// State
const state = {
    currentUser: JSON.parse(localStorage.getItem('currentUser')) || null,
    prices: {},
    signalBotEnabled: false,
    tradingBotEnabled: false,
    currentPair: 'BTCUSDT',
    currentLang: 'en',
    logs: [],
    colors: JSON.parse(localStorage.getItem('colors')) || {
        primary: '#00ffff',
        secondary: '#ff00ff',
        success: '#00ff00',
        danger: '#ff4444'
    }
};

// Apply colors
function applyColors() {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', state.colors.primary);
    root.style.setProperty('--color-secondary', state.colors.secondary);
    root.style.setProperty('--color-success', state.colors.success);
    root.style.setProperty('--color-danger', state.colors.danger);
}

// Initialize
export function initializeLegacyScript() {
    console.log('Initializing Legacy Script...');
    applyColors();
    checkAuth();
    initLanguage();
    initPairs();
    initToggles();
    loadLogs();
    
    // Add menu toggle functionality
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('active');
        });
    }
}

if (typeof window !== 'undefined') {
    // For non-module usage or direct script tag
    document.addEventListener('DOMContentLoaded', initializeLegacyScript);
}


// Check authentication
function checkAuth() {
    if (state.currentUser) {
        document.getElementById('auth-sidebar').classList.add('hidden');
        document.getElementById('main-sidebar').classList.remove('hidden');
        addLog(`Welcome ${state.currentUser.username}!`, 'success');
        startWebSocket();
    }
}

// Language switcher
function initLanguage() {
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.currentLang = btn.dataset.lang;

            document.querySelectorAll('[data-lang]').forEach(el => {
                el.style.display = el.dataset.lang === state.currentLang ? '' : 'none';
            });
        });
    });
}

// Trading pairs
function initPairs() {
    const container = document.getElementById('pairs-carousel');
    if (!container) return;

    container.innerHTML = PAIRS.map(p => `
        <div class="pair-chip ${p.symbol === state.currentPair ? 'active' : ''}" 
             onclick="switchPair('${p.symbol}')">${p.name}</div>
    `).join('');
}

// Switch pair
window.switchPair = function(symbol) {
    state.currentPair = symbol;
    document.querySelectorAll('.pair-chip').forEach(c => c.classList.remove('active'));
    document.querySelector(`[onclick="switchPair('${symbol}')"]`).classList.add('active');
    renderPrices();
};

// Bot toggles
function initToggles() {
    // Signal Bot
    const signalToggle = document.getElementById('signal-bot-toggle');
    signalToggle.addEventListener('click', () => {
        if (!state.currentUser) { showAuthModal(); return; }

        state.signalBotEnabled = !state.signalBotEnabled;
        signalToggle.classList.toggle('active', state.signalBotEnabled);
        signalToggle.classList.toggle('inactive', !state.signalBotEnabled);

        document.getElementById('status-text').textContent = state.signalBotEnabled ? 'SIGNAL ACTIVE' : 'STANDBY';
        document.getElementById('status-dot').style.background = state.signalBotEnabled ? '#00ff00' : '#666';

        if (state.signalBotEnabled) renderPrices();
        else document.getElementById('prices-grid').innerHTML = '';

        addLog(`Signal bot ${state.signalBotEnabled ? 'activated' : 'deactivated'}`, 'info');
    });

    // Trading Bot
    const tradingToggle = document.getElementById('trading-bot-toggle');
    tradingToggle.addEventListener('click', () => {
        if (!state.currentUser) { showAuthModal(); return; }

        state.tradingBotEnabled = !state.tradingBotEnabled;
        tradingToggle.classList.toggle('active', state.tradingBotEnabled);
        tradingToggle.classList.toggle('inactive', !state.tradingBotEnabled);

        addLog(`Trading bot ${state.tradingBotEnabled ? 'activated' : 'deactivated'}`, 'info');
    });
}

// WebSocket
function startWebSocket() {
    const ws = new WebSocket(`ws://${window.location.host}/ws`);

    ws.onmessage = (event) => {
        if (!state.signalBotEnabled) return;

        try {
            const data = JSON.parse(event.data);

            EXCHANGES.forEach(ex => {
                if (!ex.enabled) return;

                let price = parseFloat(data.price);
                if (state.currentPair === 'ETHUSDT') price *= 0.035;
                else if (state.currentPair === 'BNBUSDT') price *= 0.008;
                else if (state.currentPair === 'SOLUSDT') price *= 0.005;
                else if (state.currentPair === 'ADAUSDT') price *= 0.001;

                state.prices[`${ex.id}_${state.currentPair}`] = {
                    price: price,
                    timestamp: data.timestamp
                };
            });

            renderPrices();
            calculateSpreads();
        } catch (e) {}
    };
}

// Render prices
function renderPrices() {
    const grid = document.getElementById('prices-grid');
    if (!grid) return;

    const enabledExchanges = EXCHANGES.filter(ex => ex.enabled);

    grid.innerHTML = enabledExchanges.map(ex => {
        const priceData = state.prices[`${ex.id}_${state.currentPair}`];
        const price = priceData ? priceData.price.toFixed(2) : '---';

        return `
            <div class="price-card" style="border-left-color: ${ex.color}">
                <div class="price-card-header">
                    <span style="color: ${ex.color}">${ex.name}</span>
                    <span style="color: #00ff00">●</span>
                </div>
                <div class="price-card-value">$${price}</div>
                <div class="price-card-footer">
                    <span>Fee: ${(ex.tradeFee*100).toFixed(2)}%</span>
                    <span>${state.currentPair}</span>
                </div>
            </div>
        `;
    }).join('');
}

// Calculate spreads
function calculateSpreads() {
    const container = document.getElementById('spread-content');
    if (!container) return;

    const volume = parseFloat(document.getElementById('trade-volume')?.value || 200);
    const opportunities = [];
    const enabledExchanges = EXCHANGES.filter(ex => ex.enabled);

    for (let i = 0; i < enabledExchanges.length; i++) {
        for (let j = i + 1; j < enabledExchanges.length; j++) {
            const ex1 = enabledExchanges[i];
            const ex2 = enabledExchanges[j];

            const p1 = state.prices[`${ex1.id}_${state.currentPair}`]?.price;
            const p2 = state.prices[`${ex2.id}_${state.currentPair}`]?.price;

            if (!p1 || !p2) continue;

            const spread = ((p2 - p1) / p1) * 100;
            if (Math.abs(spread) < 0.01) continue;

            const buyEx = spread > 0 ? ex1 : ex2;
            const sellEx = spread > 0 ? ex2 : ex1;
            const buyPrice = spread > 0 ? p1 : p2;
            const sellPrice = spread > 0 ? p2 : p1;

            const buyFee = buyEx.tradeFee * volume;
            const sellFee = sellEx.tradeFee * (volume * sellPrice / buyPrice);
            const withdrawFee = 1.0; // Simulated withdrawal fee
            const transferFee = 1.0; // USDT transfer fee

            const grossProfit = Math.abs(sellPrice - buyPrice) * (volume / buyPrice);
            const totalFees = buyFee + sellFee + withdrawFee + transferFee;
            const netProfit = grossProfit - totalFees;

            opportunities.push({
                buy: buyEx.name,
                sell: sellEx.name,
                buyPrice,
                sellPrice,
                spread: Math.abs(spread),
                grossProfit,
                netProfit,
                totalFees,
                buyColor: buyEx.color,
                sellColor: sellEx.color
            });
        }
    }

    if (opportunities.length > 0) {
        opportunities.sort((a, b) => b.netProfit - a.netProfit);

        let html = '<table class="spread-table"><tr>';
        html += '<th>Buy</th><th>Price</th><th>Sell</th><th>Price</th>';
        html += '<th>Spread %</th><th>Gross</th><th>Fees</th><th>Net</th></tr>';

        opportunities.slice(0, 5).forEach(opp => {
            html += '<tr>';
            html += `<td style="color:${opp.buyColor}">${opp.buy}</td>`;
            html += `<td>$${opp.buyPrice.toFixed(2)}</td>`;
            html += `<td style="color:${opp.sellColor}">${opp.sell}</td>`;
            html += `<td>$${opp.sellPrice.toFixed(2)}</td>`;
            html += `<td style="color:#00ffff">${opp.spread.toFixed(3)}%</td>`;
            html += `<td>$${opp.grossProfit.toFixed(2)}</td>`;
            html += `<td>$${opp.totalFees.toFixed(2)}</td>`;
            html += `<td class="${opp.netProfit > 0 ? 'profit-positive' : 'profit-negative'}">$${opp.netProfit.toFixed(2)}</td>`;
            html += '</tr>';
        });

        html += '</table>';
        container.innerHTML = html;
    } else {
        container.innerHTML = '<div style="padding:20px;text-align:center">No spreads found</div>';
    }
}

// Auth modal
window.showAuthModal = function() {
    document.getElementById('auth-modal').classList.add('active');
};

window.switchAuthTab = function(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById(tab + '-form').classList.add('active');
    event.target.classList.add('active');
};

window.login = function() {
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        state.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        document.getElementById('auth-modal').classList.remove('active');
        checkAuth();
    } else {
        alert('Invalid credentials');
    }
};

window.register = function() {
    const email = document.getElementById('reg-email').value;
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!email || !username || !password) {
        alert('Fill all fields');
        return;
    }

    if (password !== confirm) {
        alert('Passwords do not match');
        return;
    }

    if (users.find(u => u.username === username)) {
        alert('Username exists');
        return;
    }

    users.push({ email, username, password });
    localStorage.setItem('neonUsers', JSON.stringify(users));
    alert('Registration successful! Please login.');
    switchAuthTab('login');
};

window.logout = function() {
    state.currentUser = null;
    localStorage.removeItem('currentUser');
    location.reload();
};

// Color palette
window.openColorPalette = function() {
    document.getElementById('color-modal').classList.add('active');
};

window.closeColorPalette = function() {
    document.getElementById('color-modal').classList.remove('active');
};

window.applyColorPalette = function() {
    state.colors = {
        primary: document.getElementById('color-primary').value,
        secondary: document.getElementById('color-secondary').value,
        success: document.getElementById('color-success').value,
        danger: document.getElementById('color-danger').value
    };
    localStorage.setItem('colors', JSON.stringify(state.colors));
    applyColors();
    closeColorPalette();
    addLog('Colors updated', 'success');
};

// Logs
function addLog(message, type) {
    const log = { time: new Date().toLocaleTimeString(), type, message };
    state.logs.unshift(log);
    if (state.logs.length > 50) state.logs.pop();
    localStorage.setItem('logs', JSON.stringify(state.logs));
}

function loadLogs() {
    const saved = localStorage.getItem('logs');
    if (saved) state.logs = JSON.parse(saved);
}

window.openLogs = function() {
    const container = document.getElementById('logs-container');
    container.innerHTML = state.logs.map(l => 
        `<div class="log-entry"><span class="log-time">[${l.time}]</span> <span class="log-${l.type}">${l.message}</span></div>`
    ).join('');
    document.getElementById('logs-modal').classList.add('active');
};

window.closeLogs = function() {
    document.getElementById('logs-modal').classList.remove('active');
};

// Background
document.getElementById('bg-upload')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            document.body.style.backgroundImage = `url('${event.target.result}')`;
            document.body.style.backgroundSize = 'cover';
        };
        reader.readAsDataURL(file);
    }
});

window.resetBackground = function() {
    document.body.style.backgroundImage = '';
};

// Opacity
document.getElementById('opacity-slider')?.addEventListener('input', (e) => {
    const val = e.target.value;
    document.getElementById('opacity-value').textContent = val + '%';
    document.querySelectorAll('.glass-card, .price-card').forEach(el => {
        el.style.opacity = val / 100;
    });
});

// Volume
document.getElementById('trade-volume')?.addEventListener('input', calculateSpreads);