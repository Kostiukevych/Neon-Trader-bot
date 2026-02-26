import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import path from "path";
import { fileURLToPath } from "url";
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// --- Функция для трансляции цен всем клиентам ---
const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
};

// --- Конфигурация для каждой биржи ---
const exchangesConfig = [
    // 1. Bybit (уже был)
    {
        name: 'bybit',
        url: 'wss://stream.bybit.com/v5/public/spot',
        subscribeMsg: { op: "subscribe", args: ["tickers.BTCUSDT"] },
        parsePrice: (msg: any) => msg?.data?.lastPrice,
        isSpot: true
    },
    // 2. MEXC
    {
        name: 'mexc',
        url: 'wss://wbs.mexc.com/ws',
        subscribeMsg: { method: "SUBSCRIPTION", params: ["btcusdt@ticker"] },
        parsePrice: (msg: any) => msg?.d?.c, // 'c' - последняя цена в тикере MEXC
        isSpot: true
    },
    // 3. Coinbase
    {
        name: 'coinbase',
        url: 'wss://ws-feed.exchange.coinbase.com',
        subscribeMsg: {
            type: "subscribe",
            product_ids: ["BTC-USD"],
            channels: ["ticker"]
        },
        parsePrice: (msg: any) => msg?.price,
        isSpot: true
    },
    // 4. Huobi
    {
        name: 'huobi',
        url: 'wss://api.huobi.pro/ws',
        subscribeMsg: {
            sub: "market.btcusdt.ticker"
        },
        parsePrice: (msg: any) => {
            // У Huobi данные приходят в сжатом виде (gzip) и в поле 'tick'
            if (msg?.tick) return msg.tick.close;
            if (msg?.data) return msg.data.close; // Альтернативный формат
            return undefined;
        },
        isSpot: true
    },
    // 5. Gate.io
    {
        name: 'gate',
        url: 'wss://api.gateio.ws/ws/v4/',
        subscribeMsg: {
            time: Math.floor(Date.now() / 1000),
            channel: "spot.tickers",
            event: "subscribe",
            payload: ["BTC_USDT"]
        },
        parsePrice: (msg: any) => {
            // Gate присылает обновления в result.last
            if (msg?.result?.last) return msg.result.last;
            // Или в прямом сообщении от сервера
            if (msg?.last) return msg.last;
            return undefined;
        },
        isSpot: true
    },
    // 6. KuCoin
    {
        name: 'kucoin',
        url: 'wss://ws-api-spot.kucoin.com/endpoint',
        // Для KuCoin нужно сначала получить endpoint через REST API, но мы используем публичный
        // и подписываемся после подключения через отдельное сообщение
        subscribeMsg: null, // Будем подписываться после подключения
        parsePrice: (msg: any) => {
            // KuCoin использует topic /market/ticker:BTC-USDT
            if (msg?.topic?.includes('BTC-USDT') && msg?.data?.price) {
                return msg.data.price;
            }
            return undefined;
        },
        isSpot: true,
        // Специальная обработка для KuCoin
        onOpen: (ws: WebSocket) => {
            // Сначала отправляем ping для установки соединения
            ws.send(JSON.stringify({
                id: Date.now(),
                type: 'ping'
            }));
            // Затем подписываемся
            setTimeout(() => {
                ws.send(JSON.stringify({
                    id: Date.now(),
                    type: 'subscribe',
                    topic: '/market/ticker:BTC-USDT',
                    privateChannel: false,
                    response: true
                }));
            }, 1000);
        }
    },
    // 7. Kraken
    {
        name: 'kraken',
        url: 'wss://ws.kraken.com/v2',
        subscribeMsg: {
            method: "subscribe",
            params: {
                channel: "ticker",
                symbol: ["BTC/USD"]
            }
        },
        parsePrice: (msg: any) => {
            // Kraken v2 отправляет данные в data[0].last
            if (msg?.data && msg.data[0]?.last) {
                return msg.data[0].last;
            }
            return undefined;
        },
        isSpot: true
    },
    // 8. OKX
    {
        name: 'okx',
        url: 'wss://ws.okx.com:8443/ws/v5/public',
        subscribeMsg: {
            op: "subscribe",
            args: [
                {
                    channel: "tickers",
                    instId: "BTC-USDT"
                }
            ]
        },
        parsePrice: (msg: any) => msg?.data?.[0]?.last,
        isSpot: true
    }
];

// --- Универсальная функция подключения к бирже ---
const connectExchange = (config: any) => {
    console.log(`🔄 Connecting to ${config.name}...`);

    // Функция для переподключения
    const reconnect = () => {
        setTimeout(() => {
            console.log(`🔄 Reconnecting to ${config.name}...`);
            connectExchange(config);
        }, 10000);
    };

    try {
        const ws = new WebSocket(config.url);

        // Обработка открытия соединения
        ws.on('open', () => {
            console.log(`✅ ${config.name} connected`);

            // Отправка сообщения для подписки, если оно есть
            if (config.subscribeMsg) {
                ws.send(JSON.stringify(config.subscribeMsg));
            }

            // Вызов специального обработчика открытия, если есть (для KuCoin)
            if (config.onOpen) {
                config.onOpen(ws);
            }
        });

        // Обработка входящих сообщений
        ws.on('message', (data) => {
            try {
                // Для Huobi данные могут быть в сжатом формате (gzip)
                let msg;
                const dataStr = data.toString();

                // Проверяем, не сжатые ли это данные (начинаются с не-JSON символов)
                if (dataStr.startsWith('{') || dataStr.startsWith('[')) {
                    msg = JSON.parse(dataStr);
                } else {
                    // Для Huobi - игнорируем бинарные данные (пинги и т.д.)
                    return;
                }

                // Для KuCoin нужно обрабатывать пинги
                if (config.name === 'kucoin' && msg?.type === 'pong') {
                    // Игнорируем
                    return;
                }

                // Для Gate.io и других нужно обрабатывать подтверждения подписки
                if (msg?.event === 'subscribe' && msg?.result?.status === 'success') {
                    return;
                }

                // Извлекаем цену с помощью функции parsePrice
                const price = config.parsePrice(msg);

                if (price) {
                    broadcast({
                        exchange: config.name,
                        price: price,
                        timestamp: Date.now()
                    });
                    console.log(`💰 ${config.name}: $${price}`);
                }
            } catch (e) {
                // Ошибка парсинга - игнорируем (например, пинги, подтверждения)
            }
        });

        // Обработка ошибок
        ws.on('error', (err) => {
            console.log(`⚠️ ${config.name} error: ${err.message}`);
        });

        // Обработка закрытия соединения
        ws.on('close', () => {
            console.log(`🔴 ${config.name} disconnected, reconnecting in 10s...`);
            reconnect();
        });

    } catch (error) {
        console.log(`❌ ${config.name} connection error: ${error}`);
        reconnect();
    }
};

// --- Подключаемся ко всем биржам ---
console.log(`🚀 Starting connections to ${exchangesConfig.length} exchanges...`);
exchangesConfig.forEach(connectExchange);

// --- Раздача статических файлов ---
const distPath = path.resolve(__dirname, '..', 'dist', 'public');

if (fs.existsSync(distPath)) {
    console.log(`📁 Serving static files from: ${distPath}`);
    app.use(express.static(distPath));

    app.use((_req, res) => {
        const indexPath = path.join(distPath, 'index.html');
        if (fs.existsSync(indexPath)) {
            res.sendFile(indexPath);
        } else {
            res.status(503).send(`
                <html>
                    <body style="font-family: Arial; text-align: center; padding: 2rem;">
                        <h1>Building interface...</h1>
                        <p>Frontend build in progress. Auto-refresh in 3 seconds...</p>
                        <script>setTimeout(() => location.reload(), 3000);</script>
                    </body>
                </html>
            `);
        }
    });
} else {
    console.log(`⚠️ Static directory not found: ${distPath}`);
    app.use((_req, res) => {
        res.send(`
            <html>
                <body style="font-family: Arial; text-align: center; padding: 2rem;">
                    <h1>Waiting for build...</h1>
                    <p>Static files not found. Running build process...</p>
                    <script>setTimeout(() => location.reload(), 3000);</script>
                </body>
            </html>
        `);
    });
}

// --- Запуск сервера ---
const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 SERVER ACTIVE ON PORT ${PORT}`);
    console.log(`📊 Tracking BTC price from ${exchangesConfig.length} exchanges:`);
    exchangesConfig.forEach(ex => console.log(`   - ${ex.name}`));
});