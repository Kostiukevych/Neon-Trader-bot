import { z } from 'zod';
import { insertExchangeSchema, exchanges, insertSpreadSchema, spreads, insertTradeSchema, trades, insertApiKeySchema, apiKeys } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  exchanges: {
    list: {
      method: 'GET' as const,
      path: '/api/exchanges' as const,
      responses: { 200: z.array(z.custom<typeof exchanges.$inferSelect>()) },
    },
  },
  spreads: {
    list: {
      method: 'GET' as const,
      path: '/api/spreads' as const,
      responses: { 200: z.array(z.custom<typeof spreads.$inferSelect>()) },
    },
  },
  trades: {
    list: {
      method: 'GET' as const,
      path: '/api/trades' as const,
      responses: { 200: z.array(z.custom<typeof trades.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/trades' as const,
      input: insertTradeSchema,
      responses: {
        201: z.custom<typeof trades.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/trades/:id' as const,
      input: insertTradeSchema.partial(),
      responses: {
        200: z.custom<typeof trades.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
  apiKeys: {
    list: {
      method: 'GET' as const,
      path: '/api/api-keys' as const,
      responses: { 200: z.array(z.custom<typeof apiKeys.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/api-keys' as const,
      input: insertApiKeySchema,
      responses: {
        201: z.custom<typeof apiKeys.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/api-keys/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    }
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ExchangeListResponse = z.infer<typeof api.exchanges.list.responses[200]>;
export type SpreadListResponse = z.infer<typeof api.spreads.list.responses[200]>;
export type TradeListResponse = z.infer<typeof api.trades.list.responses[200]>;
export type ApiKeyListResponse = z.infer<typeof api.apiKeys.list.responses[200]>;