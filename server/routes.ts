import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage.js";
import { api } from "@shared/routes";
import { z } from "zod";
import { WebSocketServer, WebSocket } from "ws";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  let isBotRunning = false;
  let binanceWs: WebSocket | null = null;

  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  const startBinanceFeed = () => {
    if (binanceWs) return;
    
    // Binance Futures WebSocket URL
    binanceWs = new WebSocket("wss://fstream.binance.com/ws/btcusdt@ticker");

    binanceWs.on("message", (data) => {
      if (!isBotRunning) return;
      
      const ticker = JSON.parse(data.toString());
      // Map Binance 'q' (quantity/volume) or 'p' (price change) to dummy spreads for visualization
      const spreadData = {
        pair: ticker.s,
        price: ticker.c,
        spread: (Math.random() * 0.5).toFixed(2), // Randomized for demo spread visualization
        exchange1: "Binance",
        exchange2: "Bybit",
        timestamp: new Date().toISOString()
      };

      broadcast({ type: "ticker", payload: spreadData });
    });

    binanceWs.on("close", () => {
      binanceWs = null;
      if (isBotRunning) setTimeout(startBinanceFeed, 5000);
    });
  };

  const stopBinanceFeed = () => {
    if (binanceWs) {
      binanceWs.close();
      binanceWs = null;
    }
  };

  wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "bot_status", payload: { isRunning: isBotRunning } }));
  });

  app.post("/api/bot/start", async (req, res) => {
    const keys = await storage.getApiKeys();
    if (keys.length === 0) {
      return res.status(400).json({ message: "Сначала введите API ключи и подключите биржи" });
    }
    
    isBotRunning = true;
    startBinanceFeed();
    broadcast({ type: "bot_status", payload: { isRunning: true } });
    res.json({ success: true });
  });

  app.post("/api/bot/stop", (req, res) => {
    isBotRunning = false;
    stopBinanceFeed();
    broadcast({ type: "bot_status", payload: { isRunning: false } });
    res.json({ success: true });
  });
  
  app.get(api.exchanges.list.path, async (req, res) => {
    const data = await storage.getExchanges();
    res.json(data);
  });
  
  app.get(api.spreads.list.path, async (req, res) => {
    const data = await storage.getSpreads();
    res.json(data);
  });
  
  app.get(api.trades.list.path, async (req, res) => {
    const data = await storage.getTrades();
    res.json(data);
  });
  
  app.post(api.trades.create.path, async (req, res) => {
    try {
      const input = api.trades.create.input.parse(req.body);
      const data = await storage.createTrade(input);
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      throw err;
    }
  });

  app.patch(api.trades.update.path, async (req, res) => {
    try {
      const input = api.trades.update.input.parse(req.body);
      const data = await storage.updateTrade(Number(req.params.id), input);
      if (!data) {
         return res.status(404).json({ message: 'Trade not found' });
      }
      res.json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      throw err;
    }
  });
  
  app.get(api.apiKeys.list.path, async (req, res) => {
    const data = await storage.getApiKeys();
    res.json(data);
  });

  app.post(api.apiKeys.create.path, async (req, res) => {
    try {
      const input = api.apiKeys.create.input.parse(req.body);
      const data = await storage.createApiKey(input);
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      }
      throw err;
    }
  });

  app.delete(api.apiKeys.delete.path, async (req, res) => {
    await storage.deleteApiKey(Number(req.params.id));
    res.status(204).end();
  });

  // seed data
  const existingExchanges = await storage.getExchanges();
  if (existingExchanges.length === 0) {
    await storage.createExchange({ name: 'Binance', status: 'online' });
    await storage.createExchange({ name: 'Bybit', status: 'online' });
    await storage.createExchange({ name: 'OKX', status: 'online' });
    
    await storage.createSpread({ pair: 'BTC/USDT', exchange1: 'Binance', exchange2: 'Bybit', spreadPercent: '0.15' });
    await storage.createSpread({ pair: 'ETH/USDT', exchange1: 'OKX', exchange2: 'Binance', spreadPercent: '0.22' });
    await storage.createSpread({ pair: 'SOL/USDT', exchange1: 'Bybit', exchange2: 'OKX', spreadPercent: '0.18' });
    
    await storage.createTrade({ pair: 'BTC/USDT', status: 'active', profit: '12.50' });
    await storage.createTrade({ pair: 'ETH/USDT', status: 'stopped', profit: '5.20' });
  }

  return httpServer;
}