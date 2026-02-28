import { db } from "./db.js";
import {
  exchanges, spreads, trades, apiKeys,
  type Exchange, type InsertExchange,
  type Spread, type InsertSpread,
  type Trade, type InsertTrade, type UpdateTradeRequest,
  type ApiKey, type InsertApiKey
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getExchanges(): Promise<Exchange[]>;
  createExchange(exchange: InsertExchange): Promise<Exchange>;
  
  getSpreads(): Promise<Spread[]>;
  createSpread(spread: InsertSpread): Promise<Spread>;
  
  getTrades(): Promise<Trade[]>;
  createTrade(trade: InsertTrade): Promise<Trade>;
  updateTrade(id: number, updates: UpdateTradeRequest): Promise<Trade>;
  
  getApiKeys(): Promise<ApiKey[]>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  deleteApiKey(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getExchanges(): Promise<Exchange[]> {
    return await db.select().from(exchanges);
  }
  async createExchange(exchange: InsertExchange): Promise<Exchange> {
    const [created] = await db.insert(exchanges).values(exchange).returning();
    return created;
  }
  
  async getSpreads(): Promise<Spread[]> {
    return await db.select().from(spreads);
  }
  async createSpread(spread: InsertSpread): Promise<Spread> {
    const [created] = await db.insert(spreads).values(spread).returning();
    return created;
  }
  
  async getTrades(): Promise<Trade[]> {
    return await db.select().from(trades);
  }
  async createTrade(trade: InsertTrade): Promise<Trade> {
    const [created] = await db.insert(trades).values(trade).returning();
    return created;
  }
  async updateTrade(id: number, updates: UpdateTradeRequest): Promise<Trade> {
    const [updated] = await db.update(trades).set(updates).where(eq(trades.id, id)).returning();
    return updated;
  }
  
  async getApiKeys(): Promise<ApiKey[]> {
    return await db.select().from(apiKeys);
  }
  async createApiKey(key: InsertApiKey): Promise<ApiKey> {
    const [created] = await db.insert(apiKeys).values(key).returning();
    return created;
  }
  async deleteApiKey(id: number): Promise<void> {
    await db.delete(apiKeys).where(eq(apiKeys.id, id));
  }
}

export const storage = new DatabaseStorage();