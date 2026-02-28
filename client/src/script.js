// Состояние приложения
let ws = null;
let isConnected = false;
let reconnectAttempts = 0;
let maxReconnectAttempts = 5;
let reconnectTimeout = null;
let currentTheme = '#00f3ff';
let cardOpacity = 0.85;
let signals = [];
let exchangeKeys = {};

// DOM элементы
const cardsContainer = document.getElementById('cards');
const sidebar = document.getElementById('sidebar');
const statusElement = document.getElementById('status');
const statsPanel = document.getElementById('statsPanel');

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
  initWebSocket();
  setupEventListeners();
  loadSavedSettings();
  updateStats();
});

// WebSocket подключение
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log('WebSocket подключен');
    isConnected = true;
    reconnectAttempts = 0;
    showNotification('Соединение установлено', 'success');
    updateConnectionStatus(true);

    // Запрос сохраненных ключей
    sendCommand({ action: 'GET_KEYS' });
  };

  ws.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      if (message.type === 'PONG') return;
      handleMessage(message);
    } catch (error) {
      // Silently ignore non-JSON or invalid messages to avoid console noise
    }
  };

  ws.onclose = () => {
    console.log('WebSocket отключен');
    isConnected = false;
    updateConnectionStatus(false);

    // Попытка переподключения
    if (reconnectAttempts < maxReconnectAttempts) {
      reconnectAttempts++;
      showNotification(`Попытка переподключения ${reconnectAttempts}/${maxReconnectAttempts}...`, 'warning');
      reconnectTimeout = setTimeout(initWebSocket, 3000);
    } else {
      showNotification('Не удалось подключиться к серверу', 'error');
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket ошибка:', error);
  };
}

// Обработка входящих сообщений
function handleMessage(message) {
  switch (message.type) {
    case 'SIGNAL':
      addSignal(message.data);
      updateCards();
      break;

    case 'TRADE_RESULT':
      handleTradeResult(message.data);
      break;

    case 'SYSTEM':
      showNotification(message.message, 'info');
      break;

    case 'STATUS':
      updateBotStatus(message.running);
      updateExchangeCount(message.exchanges);
      sendCommand({ action: 'GET_KEYS' });
      break;

    case 'TICKER':
      updateLiveStream(message.data);
      break;

    case 'KEYS_LIST':
      updateKeysList(message.data);
      break;

    case 'KEY_SAVED':
      showNotification(`Ключи для ${message.exchange} сохранены`, 'success');
      sendCommand({ action: 'GET_KEYS' });
      break;

    case 'HISTORY':
      signals = message.data;
      updateCards();
      break;

    case 'EXCHANGE_ERROR':
      showNotification(`Ошибка биржи ${message.data.exchange}: ${message.data.error}`, 'error');
      break;
  }
}

// Добавление сигнала
function addSignal(signal) {
  signals.unshift(signal);
  if (signals.length > 100) signals.pop();

  // Визуальный эффект при новом сигнале
  if (document.visibilityState === 'visible') {
    playSignalSound();
  }
}

// Воспроизведение звука сигнала
function playSignalSound() {
  const audio = new Audio('data:audio/wav;base64,UklGR...'); // Base64 звука
  audio.volume = 0.3;
  audio.play().catch(() => {});
}

function updateLiveStream(data) {
  const stream = document.getElementById('live-data-stream');
  if (stream) {
    const div = document.createElement('div');
    div.textContent = `[${new Date(data.timestamp).toLocaleTimeString()}] ${data.exchange.toUpperCase()} | ${data.symbol} | B: ${data.bid} | A: ${data.ask}`;
    stream.prepend(div);
    if (stream.children.length > 50) stream.lastChild.remove();
  }
}

// Обновление карточек
function updateCards() {
  if (!cardsContainer) return;

  if (signals.length === 0) {
    cardsContainer.innerHTML = `
      <div class="card" style="grid-column: 1/-1; text-align: center;">
        <h2>Ожидание сигналов</h2>
        <div class="loader"></div>
        <p>Подключаемся к биржам...</p>
      </div>
    `;
    return;
  }

  const html = signals.slice(0, 12).map(signal => {
    const fee = 0.001 * 2; // Approx 0.1% per exchange
    const netProfit = signal.profit - (fee * 100);
    return `
    <div class="card">
      <h2>${signal.symbol}</h2>
      <div style="display: flex; justify-content: space-between; margin: 15px 0;">
        <div>
          <small>Покупка</small>
          <div style="color: #00ff00; font-weight: bold;">${signal.buyEx}</div>
          <div>$${signal.buyPrice.toFixed(2)}</div>
        </div>
        <div style="text-align: right;">
          <small>Продажа</small>
          <div style="color: #ff0000; font-weight: bold;">${signal.sellEx}</div>
          <div>$${signal.sellPrice.toFixed(2)}</div>
        </div>
      </div>
      <div class="profit-calc" style="font-size: 0.8rem; margin-bottom: 10px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 5px;">
        <div style="display: flex; justify-content: space-between;">
            <span>Gross Spread:</span>
            <span>${signal.profit}%</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
            <span>Est. Fees:</span>
            <span>${(fee * 100).toFixed(2)}%</span>
        </div>
      </div>
      <div class="profit" style="color: ${netProfit > 0 ? '#00ff00' : '#ff003c'}">
        Net: +${netProfit.toFixed(3)}%
      </div>
    </div>
  `}).join('');

  cardsContainer.innerHTML = html;
}

// Обработка результата сделки
function handleTradeResult(data) {
  const { signal, results } = data;
  const successCount = results.filter(r => r.success).length;

  if (successCount === 2) {
    showNotification(`✅ Сделка исполнена: ${signal.symbol} +${signal.profit}%`, 'success');
  } else {
    showNotification(`⚠️ Частичное исполнение: ${signal.symbol}`, 'warning');
  }

  updateStats();
}

// Отправка команды на сервер
function sendCommand(command) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(command));
  } else {
    showNotification('Нет подключения к серверу', 'error');
  }
}

// Показать уведомление
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 25px;
    background: var(--card-bg);
    border: 2px solid ${type === 'success' ? '#00ff00' : type === 'error' ? '#ff0000' : 'var(--neon-color)'};
    border-radius: 10px;
    color: #fff;
    z-index: 2000;
    animation: slideIn 0.3s ease-out;
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Обновление статистики
function updateStats() {
  fetch('/api/stats')
    .then(res => res.json())
    .then(stats => {
      if (statsPanel) {
        statsPanel.innerHTML = `
          <h4>СТАТИСТИКА</h4>
          <div class="stat-item">
            <span>Клиенты:</span>
            <span class="stat-value">${stats.clients}</span>
          </div>
          <div class="stat-item">
            <span>Сигналы/24ч:</span>
            <span class="stat-value">${stats.signals24h || 0}</span>
          </div>
          <div class="stat-item">
            <span>Бирж:</span>
            <span class="stat-value" id="exchange-count">${stats.exchanges}</span>
          </div>
          <div class="stat-item">
            <span>Аптайм:</span>
            <span class="stat-value">${formatUptime(stats.uptime)}</span>
          </div>
        `;
      }
    })
    .catch(console.error);

  setTimeout(updateStats, 5000);
}

// Форматирование времени работы
function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}ч ${minutes}м`;
}

// Обновление статуса подключения
function updateConnectionStatus(connected) {
  const indicator = document.getElementById('connection-indicator');
  if (indicator) {
    indicator.style.backgroundColor = connected ? '#00ff00' : '#ff0000';
    indicator.style.boxShadow = connected ? '0 0 10px #00ff00' : '0 0 10px #ff0000';
  }
}

// Обновление статуса бота
function updateBotStatus(running) {
  const signalToggle = document.getElementById('signal-bot-toggle');
  if (signalToggle) {
    if (running) {
      signalToggle.classList.add('active');
    } else {
      signalToggle.classList.remove('active');
    }
  }

  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');

  if (startBtn && stopBtn) {
    startBtn.style.display = running ? 'none' : 'block';
    stopBtn.style.display = running ? 'block' : 'none';
  }
}

function updateExchangeCount(count) {
  const exchangeCountElement = document.getElementById('exchange-count');
  if (exchangeCountElement) {
    exchangeCountElement.textContent = count;
  }
}

// Обновление списка ключей
function updateKeysList(keys) {
  exchangeKeys = keys;
  const keysList = document.getElementById('keysList');
  if (keysList) {
    keysList.innerHTML = keys.map(key => `
      <div style="display: flex; justify-content: space-between; margin: 5px 0;">
        <span>${key.exchange}</span>
        <span style="color: ${key.hasKey ? '#00ff00' : '#ff0000'}">
          ${key.hasKey ? '✓' : '✗'}
        </span>
      </div>
    `).join('');
  }
}

function switchMode(mode) {
  const signalMode = document.getElementById('signal-mode');
  const chartsMode = document.getElementById('charts-mode');
  if (mode === 'signal') {
    signalMode.classList.remove('hidden');
    chartsMode.classList.add('hidden');
  } else if (mode === 'trading') {
    // Open trading dashboard in new tab as per requirements
    window.open('/trading-dashboard', '_blank');
  }
}
window.switchMode = switchMode;

// Настройка обработчиков событий
function setupEventListeners() {
  const exDropdown = document.getElementById('exNameDropdown');
  const apiFields = document.getElementById('apiFields');
  
  exDropdown?.addEventListener('change', (e) => {
    if (e.target.value) {
      apiFields?.classList.remove('hidden');
    } else {
      apiFields?.classList.add('hidden');
    }
  });

  const tradingToggle = document.getElementById('trading-bot-toggle');
  tradingToggle?.addEventListener('click', () => {
    tradingToggle.classList.toggle('active');
    if (tradingToggle.classList.contains('active')) {
      window.open('/trading-dashboard', '_blank');
    }
  });

  const signalToggle = document.getElementById('signal-bot-toggle');
  signalToggle?.addEventListener('click', () => {
    signalToggle.classList.toggle('active');
    const isActive = signalToggle.classList.contains('active');
    if (isActive) {
      sendCommand({ action: 'START_BOT' });
    } else {
      sendCommand({ action: 'STOP_BOT' });
    }
  });

  // Кнопки управления ботом
  document.getElementById('startBtn')?.addEventListener('click', () => {
    sendCommand({ action: 'START_BOT' });
  });

  document.getElementById('stopBtn')?.addEventListener('click', () => {
    sendCommand({ action: 'STOP_BOT' });
  });

  // Сохранение ключей
  const saveBtn = document.getElementById('saveKeyBtn');
  saveBtn?.addEventListener('click', () => {
    const exchange = document.getElementById('exNameDropdown').value;
    const key = document.getElementById('apiKey').value.trim();
    const secret = document.getElementById('apiSecret').value.trim();
    const passphrase = document.getElementById('apiPassphrase').value.trim();

    if (!exchange || !key || !secret) {
      showNotification('Please fill required fields', 'warning');
      return;
    }

    sendCommand({
      action: 'SAVE_KEY',
      exchange: exchange.toLowerCase(),
      key,
      secret,
      passphrase
    });

    // Очистка полей
    document.getElementById('apiKey').value = '';
    document.getElementById('apiSecret').value = '';
    document.getElementById('apiPassphrase').value = '';
  });

  // Удаление ключа
  document.getElementById('deleteKeyBtn')?.addEventListener('click', () => {
    const exchange = document.getElementById('exNameDropdown').value;
    if (exchange) {
      sendCommand({ action: 'DELETE_KEY', exchange });
    }
  });
}

// Загрузка сохраненных настроек
function loadSavedSettings() {
  const savedTheme = localStorage.getItem('neon-color');
  if (savedTheme) {
    changeTheme(savedTheme);
  }

  const savedOpacity = localStorage.getItem('card-opacity');
  if (savedOpacity) {
    updateOpacity(savedOpacity);
  }
}

// Функции для меню
function toggleMenu() {
  sidebar.classList.toggle('active');
}

function updateOpacity(val) {
  const opacity = val / 100;
  document.documentElement.style.setProperty('--card-bg', `rgba(10, 10, 26, ${opacity})`);
  localStorage.setItem('card-opacity', val);
}

function changeTheme(color) {
  document.documentElement.style.setProperty('--neon-color', color);
  localStorage.setItem('neon-color', color);
}

function updateBg(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      document.body.style.backgroundImage = `url(${e.target.result})`;
      localStorage.setItem('bg-image', e.target.result);
    };
    reader.readAsDataURL(input.files[0]);
  }
}

// Экспорт функций в глобальную область
window.toggleMenu = toggleMenu;
window.updateOpacity = updateOpacity;
window.changeTheme = changeTheme;
window.updateBg = updateBg;