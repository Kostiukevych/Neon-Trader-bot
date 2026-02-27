import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import path from "path";
import { fileURLToPath } from "url";
import fs from 'fs';
import zlib from 'zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const broadcast = (data: any) => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
};

// Helper function to decompress Huobi messages
const decompressHuobiData = (data: Buffer): Promise<any> => {
  return new Promise((resolve, reject) => {
    zlib.gunzip(data, (err, decompressed) => {
      if (err) {
        reject(err);
      } else {
        try {
          resolve(JSON.parse(decompressed.toString()));
        } catch (e) {
          reject(e);
        }
      }
    });
  });
};

// Get KuCoin WebSocket token
const getKuCoinToken = async (): Promise<string> => {
  try {
    const response = await fetch('https://api.kucoin.com/api/v1/bullet-public', {
      method: 'POST'
    });
    const data = await response.json();
    if (data.code === '200000') {
      return data.data.instanceServers[0].endpoint + '?token=' + data.data.token;
    }
    throw new Error('Failed to get KuCoin token');
  } catch (error) {
    console.error('KuCoin token error:', error);
    return 'wss://ws-api.kucoin.com/endpoint';
  }
};

const connectExchange = async (name: string, config: any) => {
  console.log(`🔄 Connecting to ${name}...`);

  const reconnect = () => {
    setTimeout(() => {
      console.log(`🔄 Reconnecting to ${name}...`);
      connectExchange(name, config);
    }, 10000);
  };

  try {
    let ws: WebSocket;
    let url = config.url;

    // Special handling for KuCoin
    if (name === 'kucoin') {
      url = await getKuCoinToken();
    }

    ws = new WebSocket(url);

    ws.on('open', () => {
      console.log(`✅ ${name} connected`);

      // Send subscription message
      if (config.subscribeMsg) {
        if (typeof config.subscribeMsg === 'function') {
          config.subscribeMsg(ws);
        } else {
          ws.send(JSON.stringify(config.subscribeMsg));
        }
      }
    });

    ws.on('message', async (data) => {
      try {
        let msg;

        // Handle Huobi GZIP data
        if (name === 'huobi') {
          msg = await decompressHuobiData(data as Buffer);
        } else {
          const dataStr = data.toString();
          if (dataStr.startsWith('{') || dataStr.startsWith('[')) {
            msg = JSON.parse(dataStr);
          } else {
            return; // Ignore non-JSON messages
          }
        }

        // Handle pings
        if (name === 'mexc' && msg.ping) {
          ws.send(JSON.stringify({ pong: msg.ping }));
          return;
        }
        if (name === 'kucoin' && msg.type === 'pong') {
          return;
        }
        if (name === 'huobi' && msg.ping) {
          ws.send(JSON.stringify({ pong: msg.ping }));
          return;
        }

        // Parse price based on exchange
        let price: string | undefined;

        if (name === 'bybit' && msg.data) {
          price = msg.data.lastPrice;
        } else if (name === 'mexc') {
          if (msg.d?.c) price = msg.d.c;
          else if (msg.data?.c) price = msg.data.c;
        } else if (name === 'coinbase' && msg.price) {
          price = msg.price;
        } else if (name === 'huobi') {
          if (msg.tick?.close) price = msg.tick.close;
          else if (msg.data?.close) price = msg.data.close;
        } else if (name === 'gate') {
          if (msg.result?.last) price = msg.result.last;
          else if (msg.last) price = msg.last;
        } else if (name === 'kucoin') {
          if (msg.data?.price) price = msg.data.price;
        } else if (name === 'kraken') {
          if (msg.data?.[0]?.last) price = msg.data[0].last;
        } else if (name === 'okx') {
          if (msg.data?.[0]?.last) price = msg.data[0].last;
        }

        if (price) {
          broadcast({
            exchange: name,
            price: price,
            timestamp: Date.now()
          });
          console.log(`💰 ${name}: $${price}`);
        }
      } catch (e) {
        // Ignore parse errors
      }
    });

    ws.on('error', (err) => {
      console.log(`⚠️ ${name} error: ${err.message}`);
    });

    ws.on('close', () => {
      console.log(`🔴 ${name} disconnected, reconnecting...`);
      reconnect();
    });

  } catch (error) {
    console.log(`❌ ${name} connection error:`, error);
    reconnect();
  }
};

// Exchange configurations
const exchanges = [
  {
    name: 'bybit',
    url: 'wss://stream.bybit.com/v5/public/spot',
    subscribeMsg: { op: "subscribe", args: ["tickers.BTCUSDT"] }
  },
  {
    name: 'mexc',
    url: 'wss://wsw.mexc.com/ws',
    subscribeMsg: { op: "sub.ticker", symbol: "BTC_USDT" }
  },
  {
    name: 'coinbase',
    url: 'wss://ws-feed.exchange.coinbase.com',
    subscribeMsg: {
      type: "subscribe",
      product_ids: ["BTC-USD"],
      channels: ["ticker"]
    }
  },
  {
    name: 'huobi',
    url: 'wss://api.huobi.pro/ws',
    subscribeMsg: { sub: "market.btcusdt.ticker" }
  },
  {
    name: 'gate',
    url: 'wss://api.gateio.ws/ws/v4/',
    subscribeMsg: {
      time: Math.floor(Date.now() / 1000),
      channel: "spot.tickers",
      event: "subscribe",
      payload: ["BTC_USDT"]
    }
  },
  {
    name: 'kucoin',
    url: '', // Will be obtained dynamically
    subscribeMsg: (ws: WebSocket) => {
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
  {
    name: 'kraken',
    url: 'wss://ws.kraken.com/v2',
    subscribeMsg: {
      method: "subscribe",
      params: {
        channel: "ticker",
        symbol: ["BTC/USD"]
      }
    }
  },
  {
    name: 'okx',
    url: 'wss://ws.okx.com:8443/ws/v5/public',
    subscribeMsg: {
      op: "subscribe",
      args: [{ channel: "tickers", instId: "BTC-USDT" }]
    }
  }
];

// Start all connections
console.log('🚀 Starting exchange connections...');
exchanges.forEach(ex => connectExchange(ex.name, ex));

// Serve static files
const distPath = path.resolve(__dirname, '..', 'dist', 'public');
if (fs.existsSync(distPath)) {
  console.log(`📁 Serving static from: ${distPath}`);
  app.use(express.static(distPath));

  app.use((_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🚀 SERVER ACTIVE ON PORT ${PORT}`);
});