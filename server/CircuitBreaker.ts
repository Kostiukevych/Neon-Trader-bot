interface ExchangeStats {
  errors: number;
  lastErrorTime: number;
  isOpen: boolean;
  successCount: number;
  totalRequests: number;
}

export class CircuitBreaker {
  private failureThreshold: number;
  private recoveryTimeout: number;
  private halfOpenTimeout: number;
  private stats: Map<string, ExchangeStats>;
  private halfOpenChecks: Map<string, NodeJS.Timeout>;

  constructor(
    exchanges: string[],
    failureThreshold = 3,
    recoveryTimeout = 300000, // 5 минут
    halfOpenTimeout = 60000 // 1 минута
  ) {
    this.failureThreshold = failureThreshold;
    this.recoveryTimeout = recoveryTimeout;
    this.halfOpenTimeout = halfOpenTimeout;
    this.stats = new Map();
    this.halfOpenChecks = new Map();

    exchanges.forEach(id => {
      this.stats.set(id, {
        errors: 0,
        lastErrorTime: 0,
        isOpen: false,
        successCount: 0,
        totalRequests: 0
      });
    });
  }

  canTrade(exchangeId: string): boolean {
    const stats = this.stats.get(exchangeId);
    if (!stats) return true;

    // Обновляем статистику запросов
    stats.totalRequests++;

    if (stats.isOpen) {
      // Проверяем, не прошло ли достаточно времени для half-open состояния
      if (Date.now() - stats.lastErrorTime > this.recoveryTimeout) {
        this.halfOpen(exchangeId);
        return true; // Разрешаем один запрос для проверки
      }
      return false;
    }

    return true;
  }

  private halfOpen(exchangeId: string): void {
    const stats = this.stats.get(exchangeId)!;
    stats.isOpen = 'half-open' as any; // Используем как строку для состояния

    // Устанавливаем таймаут для проверки
    const timeout = setTimeout(() => {
      this.checkHalfOpenStatus(exchangeId);
    }, this.halfOpenTimeout);

    this.halfOpenChecks.set(exchangeId, timeout);
  }

  private checkHalfOpenStatus(exchangeId: string): void {
    const stats = this.stats.get(exchangeId)!;
    const halfOpenCheck = this.halfOpenChecks.get(exchangeId);

    if (halfOpenCheck) {
      clearTimeout(halfOpenCheck);
      this.halfOpenChecks.delete(exchangeId);
    }

    // Если в half-open состоянии было больше успехов, чем неудач
    if (stats.successCount > stats.errors) {
      stats.isOpen = false;
      stats.errors = 0;
      stats.successCount = 0;
      console.log(`✅ Circuit breaker closed for ${exchangeId}`);
    } else {
      stats.isOpen = true;
      stats.lastErrorTime = Date.now();
      console.log(`🔴 Circuit breaker still open for ${exchangeId}`);
    }
  }

  recordFailure(exchangeId: string, error?: any): void {
    const stats = this.stats.get(exchangeId);
    if (!stats) return;

    stats.errors++;
    stats.lastErrorTime = Date.now();

    // Логируем ошибку для отладки
    if (error) {
      console.error(`❌ Failure on ${exchangeId}:`, error.message);
    }

    if (stats.errors >= this.failureThreshold) {
      stats.isOpen = true;
      console.log(`🔴 Circuit breaker opened for ${exchangeId}`);

      // Очищаем half-open check если есть
      const halfOpenCheck = this.halfOpenChecks.get(exchangeId);
      if (halfOpenCheck) {
        clearTimeout(halfOpenCheck);
        this.halfOpenChecks.delete(exchangeId);
      }
    }
  }

  recordSuccess(exchangeId: string): void {
    const stats = this.stats.get(exchangeId);
    if (!stats) return;

    stats.successCount++;

    // Если в half-open состоянии, обновляем статистику
    if (stats.isOpen === 'half-open' as any) {
      // Ждем окончания проверки
    } else {
      stats.errors = 0;
    }
  }

  getStats(exchangeId: string): ExchangeStats | undefined {
    return this.stats.get(exchangeId);
  }

  getAllStats(): Record<string, ExchangeStats> {
    const result: Record<string, ExchangeStats> = {};
    for (const [id, stats] of this.stats) {
      result[id] = { ...stats };
    }
    return result;
  }

  reset(exchangeId?: string): void {
    if (exchangeId) {
      const stats = this.stats.get(exchangeId);
      if (stats) {
        stats.errors = 0;
        stats.isOpen = false;
        stats.successCount = 0;
        stats.totalRequests = 0;
      }
    } else {
      for (const [id, stats] of this.stats) {
        stats.errors = 0;
        stats.isOpen = false;
        stats.successCount = 0;
        stats.totalRequests = 0;
      }
    }
  }
}