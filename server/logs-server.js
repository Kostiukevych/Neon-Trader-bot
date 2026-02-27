const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001; // Используем другой порт, чтобы не конфликтовать с основным сервером
const LOG_FILE = path.join(__dirname, 'trades_history.txt');

// Разрешаем CORS для основного приложения
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

app.use(express.json());

// Функция для записи лога в файл
const logTrade = (buyExchange, sellExchange, buyPrice, sellPrice, volume, success) => {
    const now = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });
    const spread = ((sellPrice - buyPrice) / buyPrice) * 100;

    const feeRate = 0.001; // 0.1% комиссия
    const fees = (buyPrice * volume * feeRate) + (sellPrice * volume * feeRate);
    const netProfit = ((sellPrice - buyPrice) * volume) - fees;

    const tradeInfo = `
==================================================
📅 Дата и время: ${now}
🤖 Биржи: ${buyExchange} ➔ ${sellExchange}
📊 Статус: ${success ? "✅ УСПЕШНО" : "❌ НЕУСПЕШНО"}
💰 Цена покупки: $${buyPrice.toFixed(2)}
💰 Цена продажи: $${sellPrice.toFixed(2)}
📦 Объем: ${volume} USDT
📈 Спред: ${spread.toFixed(3)}%
💵 Чистый профит: $${netProfit.toFixed(2)} USDT
==================================================
`;

    // Дописываем в файл
    fs.appendFile(LOG_FILE, tradeInfo, (err) => {
        if (err) console.error("❌ Ошибка записи лога:", err);
        else console.log("✅ Лог успешно записан");
    });

    return { tradeInfo, netProfit };
};

// API endpoint для записи лога
app.post('/api/log-trade', (req, res) => {
    const { buyExchange, sellExchange, buyPrice, sellPrice, volume, success } = req.body;

    if (!buyExchange || !sellExchange || !buyPrice || !sellPrice || !volume) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = logTrade(buyExchange, sellExchange, buyPrice, sellPrice, volume, success !== false);

    res.json({ 
        success: true, 
        message: 'Trade logged successfully',
        profit: result.netProfit
    });
});

// API endpoint для получения всех логов
app.get('/api/logs', (req, res) => {
    if (fs.existsSync(LOG_FILE)) {
        const logs = fs.readFileSync(LOG_FILE, 'utf8');
        res.json({ logs });
    } else {
        res.json({ logs: 'No logs yet' });
    }
});

// API endpoint для скачивания логов
app.get('/api/download-logs', (req, res) => {
    if (fs.existsSync(LOG_FILE)) {
        res.download(LOG_FILE, `arbitrage_logs_${Date.now()}.txt`);
    } else {
        res.status(404).send("Логов пока нет.");
    }
});

// API endpoint для очистки логов
app.delete('/api/clear-logs', (req, res) => {
    if (fs.existsSync(LOG_FILE)) {
        fs.writeFileSync(LOG_FILE, '');
        res.json({ success: true, message: 'Logs cleared' });
    } else {
        res.json({ success: true, message: 'No logs to clear' });
    }
});

// Пример имитации сделки для теста
app.get('/api/test-trade', (req, res) => {
    const testTrade = logTrade(
        "Bybit", 
        "OKX", 
        42000 + Math.random() * 100, 
        42120 + Math.random() * 100, 
        0.5, 
        true
    );

    res.json({ 
        success: true, 
        message: 'Test trade executed',
        trade: testTrade.tradeInfo
    });
});

// Запускаем сервер
app.listen(PORT, '0.0.0.0', () => {
    console.log(`
╔════════════════════════════════════════╗
║     📝 LOGS SERVER RUNNING             ║
╠════════════════════════════════════════╣
║  Port: ${PORT}                          ║
║  Log file: ${LOG_FILE}   ║
║                                        ║
║  Endpoints:                            ║
║  POST  /api/log-trade    - Запись лога ║
║  GET   /api/logs         - Просмотр    ║
║  GET   /api/download-logs - Скачать    ║
║  DELETE /api/clear-logs  - Очистить    ║
║  GET   /api/test-trade   - Тест        ║
╚════════════════════════════════════════╝
    `);
});

// Обработка ошибок
process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
});

process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err);
});