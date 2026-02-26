import React, { useState } from 'react'
import { Info, TrendingUp, TrendingDown } from 'lucide-react'

interface SpreadTableProps {
  prices: Record<string, { exchange: string; price: string; timestamp: number }>
}

interface SpreadOpportunity {
  pair: string
  buyExchange: string
  sellExchange: string
  buyPrice: number
  sellPrice: number
  spreadPercent: number
  volume: number
  profit: number
}

const SpreadTable: React.FC<SpreadTableProps> = ({ prices }) => {
  const [orderVolume, setOrderVolume] = useState(200) // USDT
  const [selectedPair, setSelectedPair] = useState('BTC/USDT')

  // Все возможные пары для мониторинга
  const pairs = [
    { name: 'BTC/USDT', symbol: 'btcusdt' },
    { name: 'ETH/USDT', symbol: 'ethusdt' },
    { name: 'BNB/USDT', symbol: 'bnbusdt' },
    { name: 'SOL/USDT', symbol: 'solusdt' },
    { name: 'XRP/USDT', symbol: 'xrpusdt' },
    { name: 'DOGE/USDT', symbol: 'dogeusdt' }
  ]

  // Доступные биржи
  const exchanges = [
    'bybit', 'mexc', 'coinbase', 'huobi', 'gate', 'kucoin', 'kraken', 'okx'
  ]

  // Генерируем спред возможности
  const opportunities: SpreadOpportunity[] = []

  exchanges.forEach((buyEx, i) => {
    exchanges.slice(i + 1).forEach((sellEx) => {
      const buyPrice = parseFloat(prices[buyEx]?.price || '0')
      const sellPrice = parseFloat(prices[sellEx]?.price || '0')

      if (buyPrice > 0 && sellPrice > 0) {
        const spreadPercent = ((sellPrice - buyPrice) / buyPrice) * 100
        const profit = (sellPrice - buyPrice) * (orderVolume / buyPrice)

        opportunities.push({
          pair: selectedPair,
          buyExchange: buyEx,
          sellExchange: sellEx,
          buyPrice,
          sellPrice,
          spreadPercent,
          volume: orderVolume,
          profit
        })
      }
    })
  })

  // Сортируем по спреду (от большего к меньшему)
  const sortedOpportunities = opportunities
    .filter(opp => Math.abs(opp.spreadPercent) > 0.1) // Только значимые спреды
    .sort((a, b) => Math.abs(b.spreadPercent) - Math.abs(a.spreadPercent))
    .slice(0, 10) // Топ 10

  return (
    <div className="bg-[#1e293b] rounded-xl p-4 border border-[#334155]">
      {/* Заголовок и контролы */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-white">Spread Opportunities</h3>
          <div className="relative group">
            <Info className="w-4 h-4 text-[#64748b] cursor-help" />
            <div className="absolute bottom-full left-0 mb-2 w-64 p-2 bg-[#0f172a] border border-[#334155] rounded-lg text-xs text-[#94a3b8] hidden group-hover:block z-10">
              Spread = Price difference between exchanges.<br/>
              Profit calculated for {orderVolume} USDT order size.
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <select
            value={selectedPair}
            onChange={(e) => setSelectedPair(e.target.value)}
            className="bg-[#334155] text-white rounded-lg px-3 py-1 text-sm border border-[#3b4252] focus:border-[#3b82f6] outline-none"
          >
            {pairs.map(pair => (
              <option key={pair.name} value={pair.name}>{pair.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span className="text-sm text-[#94a3b8]">Volume:</span>
            <input
              type="number"
              value={orderVolume}
              onChange={(e) => setOrderVolume(Number(e.target.value))}
              min="10"
              max="10000"
              step="10"
              className="w-24 bg-[#334155] text-white rounded-lg px-3 py-1 text-sm border border-[#3b4252] focus:border-[#3b82f6] outline-none"
            />
            <span className="text-sm text-[#94a3b8]">USDT</span>
          </div>
        </div>
      </div>

      {/* Таблица спредов */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[#94a3b8] border-b border-[#334155]">
              <th className="text-left py-2">Pair</th>
              <th className="text-left py-2">Buy Exchange</th>
              <th className="text-left py-2">Buy Price</th>
              <th className="text-left py-2">Sell Exchange</th>
              <th className="text-left py-2">Sell Price</th>
              <th className="text-right py-2">Spread %</th>
              <th className="text-right py-2">Volume (USDT)</th>
              <th className="text-right py-2">Est. Profit (USDT)</th>
              <th className="text-center py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {sortedOpportunities.map((opp, index) => {
              const isProfitable = opp.spreadPercent > 0

              return (
                <tr 
                  key={index} 
                  className="border-b border-[#334155] hover:bg-[#334155]/50 transition-colors"
                >
                  <td className="py-3 font-medium text-white">{opp.pair}</td>
                  <td className="py-3">
                    <span className="capitalize text-[#22c55e]">{opp.buyExchange}</span>
                  </td>
                  <td className="py-3 font-mono">${opp.buyPrice.toFixed(2)}</td>
                  <td className="py-3">
                    <span className="capitalize text-[#ef4444]">{opp.sellExchange}</span>
                  </td>
                  <td className="py-3 font-mono">${opp.sellPrice.toFixed(2)}</td>
                  <td className="py-3 text-right">
                    <span className={`flex items-center justify-end gap-1 font-mono font-bold ${
                      opp.spreadPercent > 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                    }`}>
                      {opp.spreadPercent > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {Math.abs(opp.spreadPercent).toFixed(2)}%
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono text-[#94a3b8]">
                    ${opp.volume.toFixed(0)}
                  </td>
                  <td className="py-3 text-right">
                    <span className={`font-mono font-bold ${
                      opp.profit > 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                    }`}>
                      ${opp.profit.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <button className="px-3 py-1 bg-[#3b82f6] text-white rounded-lg text-xs hover:bg-[#2563eb] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={Math.abs(opp.profit) < 1}>
                      Execute
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {sortedOpportunities.length === 0 && (
          <div className="text-center py-8 text-[#94a3b8]">
            No significant spread opportunities found at the moment
          </div>
        )}
      </div>

      {/* Статистика */}
      <div className="mt-4 grid grid-cols-3 gap-4 p-3 bg-[#0f172a] rounded-lg">
        <div>
          <div className="text-xs text-[#64748b]">Best Spread</div>
          <div className="text-lg font-bold text-[#22c55e]">
            {sortedOpportunities[0]?.spreadPercent.toFixed(2)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748b]">Max Profit (USDT)</div>
          <div className="text-lg font-bold text-[#22c55e]">
            ${sortedOpportunities[0]?.profit.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#64748b]">Active Pairs</div>
          <div className="text-lg font-bold text-white">{pairs.length}</div>
        </div>
      </div>
    </div>
  )
}

export default SpreadTable