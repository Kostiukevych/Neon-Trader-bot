import { pgTable, text, serial, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const exchanges = pgTable("exchanges", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  status: text("status").notNull().default('online'),
  lastChecked: timestamp("last_checked").defaultNow(),
});

export const spreads = pgTable("spreads", {
  id: serial("id").primaryKey(),
  pair: text("pair").notNull(),
  exchange1: text("exchange_1").notNull(),
  exchange2: text("exchange_2").notNull(),
  spreadPercent: numeric("spread_percent").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const trades = pgTable("trades", {
  id: serial("id").primaryKey(),
  pair: text("pair").notNull(),
  status: text("status").notNull().default('active'),
  profit: numeric("profit").default('0'),
  startTime: timestamp("start_time").defaultNow(),
});

export const apiKeys = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  exchange: text("exchange").notNull(),
  apiKey: text("api_key").notNull(),
  apiSecret: text("api_secret").notNull(),
  isVerified: boolean("is_verified").default(false),
});

export const insertExchangeSchema = createInsertSchema(exchanges).omit({ id: true, lastChecked: true });
export const insertSpreadSchema = createInsertSchema(spreads).omit({ id: true, timestamp: true });
export const insertTradeSchema = createInsertSchema(trades).omit({ id: true, startTime: true });
export const insertApiKeySchema = createInsertSchema(apiKeys).omit({ id: true, isVerified: true });

export type Exchange = typeof exchanges.$inferSelect;
export type InsertExchange = z.infer<typeof insertExchangeSchema>;
export type Spread = typeof spreads.$inferSelect;
export type InsertSpread = z.infer<typeof insertSpreadSchema>;
export type Trade = typeof trades.$inferSelect;
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

export type UpdateTradeRequest = Partial<InsertTrade>;

export const WS_EVENTS = {
  TICKER: 'ticker',
  BOT_STATUS: 'bot_status',
} as const;

export interface WsMessage<T = unknown> {
  type: keyof typeof WS_EVENTS;
  payload: T;
}