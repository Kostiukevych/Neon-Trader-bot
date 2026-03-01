import ccxt from 'ccxt';
import { ApiKeys } from './types';
import { EventEmitter } from 'events';

interface TradeResult {
  success: boolean;
  step: string;
  details?: any;
  error?: string;
  timestamp: number;
}

interface ArbitrageSignal {
  symbol: string;
  buyEx: string;
  sellEx: string;
  profit: number;
  buyPrice: number;
  sellPrice: number;
  volume24h?: number;
  confidence?: number;
  timestamp?: number;
  id?: string;
}

interface NetworkInfo {
  network: string;
  name: string;
  fee: number;
  withdrawalEnabled: boolean;
  depositEnabled: boolean;
  minWithdraw?: number;
  maxWithdraw?: number;
  confirmationTime?: number; // примерное время подтверждения в минутах
}

export class TradeExecutor extends EventEmitter {
  private exchanges: Map<string, any> = new Map();
  private checkInterval = 30000; // 30 секунд для проверки баланса
  private maxCheckAttempts = 60; // Максимум 30 минут ожидания (60 * 30сек)
  private slippageTolerance = 0.02; // 2% допустимого проскальзывания цены

  constructor(private exchangesList: string[]) {
    super();
  }

  /**
   * Основной метод для выполнения полного цикла межбиржевого арбитража
   */
  async executeArbitrageCycle(signal: ArbitrageSignal, keys: Record<string, ApiKeys>): Promise<TradeResult[]> {
    const { buyEx, sellEx, symbol, profit } = signal;
    const [coin, baseCurrency] = symbol.split('/'); // Например: BTC/USDT -> BTC и USDT

    const results: TradeResult[] = [];
    const startTime = Date.now();

    console.log(`\n🚀 НАЧАЛО АРБИТРАЖНОГО ЦИКЛА`);
    console.log(`📊 Сигнал: ${symbol} | ${buyEx} → ${sellEx} | Ожидаемая прибыль: ${profit}%`);

    try {
      // Инициализация бирж
      results.push(await this.logStep('init', 'Инициализация бирж'));
      const exA = await this.initializeExchange(buyEx, keys[buyEx]);
      const exB = await this.initializeExchange(sellEx, keys[sellEx]);

      // Загружаем рынки для получения информации о сетях
      await Promise.all([exA.loadMarkets(), exB.loadMarkets()]);

      // 1. АНАЛИЗ И ПРОВЕРКА СЕТЕЙ
      results.push(await this.logStep('network_analysis', 'Анализ доступных сетей'));

      const networkInfo = await this.findOptimalNetwork(exA, exB, coin);
      if (!networkInfo) {
        throw new Error(`Не найдено общей сети для перевода ${coin} между ${buyEx} и ${sellEx}`);
      }

      console.log(`✅ Оптимальная сеть: ${networkInfo.network}`);
      console.log(`💰 Комиссия вывода: ${networkInfo.fee} ${coin}`);
      console.log(`⏱️ Примерное время подтверждения: ${networkInfo.confirmationTime || '?'} минут`);

      // Проверяем, покрывает ли профит комиссию за вывод
      const profitInCoin = (signal.sellPrice - signal.buyPrice) * (signal.volume24h || 0.01);
      if (profitInCoin < networkInfo.fee) {
        throw new Error(`Комиссия за вывод (${networkInfo.fee} ${coin}) превышает прибыль (${profitInCoin.toFixed(6)} ${coin})`);
      }

      // 2. ПРОВЕРКА БАЛАНСОВ
      results.push(await this.logStep('balance_check', 'Проверка балансов'));

      const balanceA = await exA.fetchBalance();
      const requiredQuote = signal.buyPrice * (signal.volume24h || 0.01);
      const availableQuote = balanceA[baseCurrency]?.free || 0;

      if (availableQuote < requiredQuote) {
        throw new Error(`Недостаточно ${baseCurrency} на ${buyEx}. Доступно: ${availableQuote}, нужно: ${requiredQuote}`);
      }

      // 3. ПОКУПКА НА БИРЖЕ А
      results.push(await this.logStep('buy_order', `Покупка ${signal.volume24h || 0.01} ${coin} на ${buyEx}`));

      const buyOrder = await this.executeWithRetry(
        exA, 
        'createMarketBuyOrder', 
        [symbol, signal.volume24h || 0.01],
        buyEx
      );

      console.log(`✅ Покупка завершена: ID ${buyOrder.id}`);
      console.log(`💰 Цена исполнения: ${buyOrder.price || signal.buyPrice}`);

      // 4. ВЫВОД С БИРЖИ А НА БИРЖУ Б
      results.push(await this.logStep('withdrawal', `Вывод ${coin} с ${buyEx} на ${sellEx}`));

      // Получаем адрес депозита на бирже Б
      const depositAddress = await this.getDepositAddress(exB, coin, networkInfo.network);

      // Сумма для вывода (минус комиссия)
      const withdrawAmount = (signal.volume24h || 0.01) - networkInfo.fee;

      // Выполняем вывод
      const withdrawal = await exA.withdraw(
        coin, 
        withdrawAmount, 
        depositAddress.address, 
        depositAddress.tag, 
        { network: networkInfo.network }
      );

      console.log(`🚀 Транзакция отправлена. TXID: ${withdrawal.id}`);
      console.log(`🔗 Сеть: ${networkInfo.network}`);
      console.log(`📤 Сумма вывода: ${withdrawAmount} ${coin}`);

      // 5. МОНИТОРИНГ ПОСТУПЛЕНИЯ СРЕДСТВ
      results.push(await this.logStep('monitoring', 'Ожидание поступления средств'));

      const depositReceived = await this.waitForDeposit(
        exB, 
        coin, 
        withdrawAmount,
        networkInfo.confirmationTime
      );

      if (!depositReceived) {
        throw new Error(`Таймаут ожидания депозита. Возможно, транзакция зависла в блокчейне. TXID: ${withdrawal.id}`);
      }

      // 6. ПРОДАЖА НА БИРЖЕ Б
      results.push(await this.logStep('sell_order', `Продажа ${coin} на ${sellEx}`));

      // Проверяем актуальную цену
      const currentTicker = await exB.fetchTicker(symbol);
      const currentPrice = currentTicker.bid;
      const priceDrop = ((signal.sellPrice - currentPrice) / signal.sellPrice) * 100;

      if (priceDrop > this.slippageTolerance * 100) {
        console.warn(`⚠️ ВНИМАНИЕ: Цена упала на ${priceDrop.toFixed(2)}%!`);
        this.emit('warning', {
          type: 'price_drop',
          message: `Цена упала на ${priceDrop.toFixed(2)}% за время перевода`,
          expectedPrice: signal.sellPrice,
          currentPrice
        });
      }

      // Получаем актуальный баланс для продажи
      const currentBalance = (await exB.fetchBalance())[coin]?.free || 0;

      const sellOrder = await this.executeWithRetry(
        exB,
        'createMarketSellOrder',
        [symbol, currentBalance],
        sellEx
      );

      console.log(`✅ Продажа завершена: ID ${sellOrder.id}`);
      console.log(`💰 Цена исполнения: ${sellOrder.price || currentPrice}`);

      // 7. ВОЗВРАТ USDT НА ИСХОДНУЮ БИРЖУ
      results.push(await this.logStep('return_funds', `Возврат ${baseCurrency} на ${buyEx}`));

      // Находим оптимальную сеть для USDT
      const usdtNetwork = await this.findOptimalNetwork(exB, exA, baseCurrency);
      if (!usdtNetwork) {
        throw new Error(`Не найдено общей сети для возврата ${baseCurrency}`);
      }

      // Получаем адрес депозита на бирже А
      const returnAddress = await this.getDepositAddress(exA, baseCurrency, usdtNetwork.network);

      // Получаем баланс USDT на бирже Б
      const usdtBalance = (await exB.fetchBalance())[baseCurrency]?.free || 0;

      if (usdtBalance > 0) {
        const returnWithdrawal = await exB.withdraw(
          baseCurrency,
          usdtBalance - (usdtNetwork.fee || 0),
          returnAddress.address,
          returnAddress.tag,
          { network: usdtNetwork.network }
        );

        console.log(`💰 Возвращено ${usdtBalance} ${baseCurrency} на ${buyEx}`);
        console.log(`🔄 Транзакция возврата: ${returnWithdrawal.id}`);
      }

      // Подсчет итоговой прибыли
      const endTime = Date.now();
      const cycleTime = ((endTime - startTime) / 1000 / 60).toFixed(1);

      console.log(`\n🏁 ЦИКЛ АРБИТРАЖА УСПЕШНО ЗАВЕРШЕН!`);
      console.log(`⏱️ Время выполнения: ${cycleTime} минут`);

      results.push({
        success: true,
        step: 'complete',
        details: {
          buyOrder: buyOrder.id,
          withdrawal: withdrawal.id,
          sellOrder: sellOrder.id,
          network: networkInfo.network,
          cycleTime: `${cycleTime} мин`
        },
        timestamp: Date.now()
      });

      this.emit('cycle-complete', { 
        signal, 
        results,
        duration: cycleTime,
        profit: profit
      });

    } catch (error: any) {
      console.error(`❌ КРИТИЧЕСКАЯ ОШИБКА В ЦИКЛЕ: ${error.message}`);

      // Экстренное уведомление
      this.emit('trade-error', { 
        error: error.message,
        signal,
        results
      });

      results.push({
        success: false,
        step: 'error',
        error: error.message,
        timestamp: Date.now()
      });

      // Попытка отката или уведомления
      await this.handleEmergency(error, signal, keys);
    }

    return results;
  }

  /**
   * Поиск оптимальной общей сети для перевода между биржами
   */
  private async findOptimalNetwork(
    fromExchange: any, 
    toExchange: any, 
    coin: string
  ): Promise<NetworkInfo | null> {
    try {
      // Получаем информацию о валютах с обеих бирж
      const [currenciesA, currenciesB] = await Promise.all([
        fromExchange.fetchCurrencies(),
        toExchange.fetchCurrencies()
      ]);

      const coinDataA = currenciesA[coin];
      const coinDataB = currenciesB[coin];

      if (!coinDataA || !coinDataB) {
        throw new Error(`Информация о ${coin} недоступна на одной из бирж`);
      }

      const commonNetworks: NetworkInfo[] = [];

      // Собираем информацию о доступных сетях
      for (const [network, infoA] of Object.entries(coinDataA.networks || {})) {
        const infoB = coinDataB.networks?.[network];

        if (infoB && infoA) {
          // Проверяем, что сеть поддерживает вывод на бирже А и депозит на бирже Б
          if (infoA.withdraw && infoB.deposit) {
            commonNetworks.push({
              network,
              name: infoA.name || network,
              fee: infoA.fee || 0,
              withdrawalEnabled: infoA.withdraw,
              depositEnabled: infoB.deposit,
              minWithdraw: infoA.minWithdraw,
              maxWithdraw: infoA.maxWithdraw,
              confirmationTime: infoA.confirmations || 10 // примерное время
            });
          }
        }
      }

      if (commonNetworks.length === 0) {
        return null;
      }

      // Выбираем самую дешевую сеть
      commonNetworks.sort((a, b) => a.fee - b.fee);

      // Приоритет: TRC20 > BEP20 > ERC20 (по скорости и цене)
      const priorityNetworks = ['TRC20', 'BEP20', 'SOL', 'MATIC', 'AVAX'];
      for (const priority of priorityNetworks) {
        const found = commonNetworks.find(n => n.network.includes(priority));
        if (found) return found;
      }

      return commonNetworks[0]; // возвращаем самую дешевую

    } catch (error) {
      console.error('Ошибка при поиске сети:', error);
      return null;
    }
  }

  /**
   * Получение адреса депозита с проверкой доступности
   */
  private async getDepositAddress(exchange: any, coin: string, network: string): Promise<any> {
    try {
      const address = await exchange.fetchDepositAddress(coin, { network });

      if (!address.address) {
        throw new Error(`Не удалось получить адрес депозита для ${coin} через ${network}`);
      }

      return address;
    } catch (error) {
      // Если fetchDepositAddress не поддерживается, пробуем альтернативный метод
      if (exchange.has['fetchDepositAddressesByNetwork']) {
        const addresses = await exchange.fetchDepositAddressesByNetwork(coin);
        return addresses[network];
      }
      throw error;
    }
  }

  /**
   * Ожидание поступления депозита с проверкой баланса
   */
  private async waitForDeposit(
    exchange: any,
    coin: string,
    expectedAmount: number,
    estimatedTime?: number
  ): Promise<boolean> {
    const initialBalance = (await exchange.fetchBalance())[coin]?.free || 0;
    let attempts = 0;
    const maxAttempts = estimatedTime 
      ? Math.ceil(estimatedTime * 60 * 1000 / this.checkInterval) 
      : this.maxCheckAttempts;

    console.log(`📊 Текущий баланс ${coin}: ${initialBalance}`);
    console.log(`⏳ Ожидаем поступление ${expectedAmount} ${coin}...`);

    while (attempts < maxAttempts) {
      attempts++;

      await new Promise(resolve => setTimeout(resolve, this.checkInterval));

      try {
        const currentBalance = (await exchange.fetchBalance())[coin]?.free || 0;
        const received = currentBalance - initialBalance;

        if (received >= expectedAmount * 0.99) { // допускаем погрешность 1%
          console.log(`✅ Депозит получен! Получено: ${received} ${coin}`);
          return true;
        }

        console.log(`⏱️ Проверка ${attempts}/${maxAttempts}: получено ${received.toFixed(6)} ${coin}`);

      } catch (error) {
        console.warn(`⚠️ Ошибка при проверке баланса: ${error.message}`);
      }
    }

    console.error(`❌ Таймаут ожидания депозита после ${attempts} попыток`);
    return false;
  }

  /**
   * Выполнение запроса с повторными попытками
   */
  private async executeWithRetry(
    exchange: any,
    method: string,
    params: any[],
    exchangeId: string,
    retryCount = 0,
    maxRetries = 3
  ): Promise<any> {
    try {
      return await exchange[method](...params);
    } catch (error: any) {
      if (retryCount < maxRetries && this.isRetryableError(error)) {
        const delay = Math.pow(2, retryCount) * 1000;
        console.log(`🔄 Повторная попытка ${retryCount + 1}/${maxRetries} через ${delay}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.executeWithRetry(exchange, method, params, exchangeId, retryCount + 1, maxRetries);
      }
      throw error;
    }
  }

  /**
   * Проверка, можно ли повторить запрос
   */
  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      'RequestTimeout',
      'RateLimitExceeded',
      'NetworkError',
      'ServerError',
      'ECONNRESET',
      'ETIMEDOUT',
      'SOCKET'
    ];

    return retryableErrors.some(e => 
      error.message?.includes(e) || error.code?.includes(e)
    );
  }

  /**
   * Логирование шага
   */
  private async logStep(step: string, message: string): Promise<TradeResult> {
    console.log(`[${new Date().toLocaleTimeString()}] ${step}: ${message}`);
    return {
      success: true,
      step,
      details: { message },
      timestamp: Date.now()
    };
  }

  /**
   * Обработка экстренных ситуаций
   */
  private async handleEmergency(error: Error, signal: any, keys: Record<string, ApiKeys>): Promise<void> {
    console.error('🚨 ЭКСТРЕННАЯ СИТУАЦИЯ!');

    // Отправляем уведомление (можно интегрировать с Telegram)
    this.emit('emergency', {
      type: 'arbitrage_failed',
      signal,
      error: error.message,
      timestamp: Date.now()
    });

    // Здесь можно добавить логику частичного отката или хеджирования
  }

  /**
   * Очистка кэша бирж
   */
  clearCache(): void {
    this.exchanges.clear();
  }

  /**
   * Проверка статуса ввода/вывода для монеты
   */
  async checkTransferStatus(
    exchangeId: string,
    coin: string,
    keys: ApiKeys
  ): Promise<{ withdraw: boolean; deposit: boolean; networks: any[] }> {
    const exchange = await this.initializeExchange(exchangeId, keys);
    await exchange.loadMarkets();

    const currencies = await exchange.fetchCurrencies();
    const coinData = currencies[coin];

    if (!coinData) {
      throw new Error(`Монета ${coin} не найдена на бирже ${exchangeId}`);
    }

    const networks = Object.entries(coinData.networks || {}).map(([net, info]: [string, any]) => ({
      network: net,
      name: info.name,
      fee: info.fee,
      withdraw: info.withdraw,
      deposit: info.deposit,
      minWithdraw: info.minWithdraw
    }));

    return {
      withdraw: coinData.withdraw || false,
      deposit: coinData.deposit || false,
      networks
    };
  }

  private async initializeExchange(exchangeId: string, keys: ApiKeys): Promise<any> {
    const cacheKey = `${exchangeId}-${keys.key}`;

    if (this.exchanges.has(cacheKey)) {
      return this.exchanges.get(cacheKey);
    }

    const exchange = new (ccxt.pro as any)[exchangeId]({
      apiKey: keys.key,
      secret: keys.secret,
      password: keys.passphrase,
      enableRateLimit: true,
      timeout: 30000,
      options: {
        fetchCurrencies: true,
        defaultNetwork: 'TRC20',
        networks: {
          TRC20: 'TRC20',
          BEP20: 'BEP20',
          ERC20: 'ERC20'
        }
      }
    });

    // Проверка соединения
    await exchange.loadMarkets();

    this.exchanges.set(cacheKey, exchange);
    return exchange;
  }
}