import React, { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'

interface CandlestickChartProps {
  symbol: string
  interval: '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d'
}

interface CandleData {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ symbol, interval }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [candles, setCandles] = useState<CandleData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedInterval, setSelectedInterval] = useState(interval)

  // Генерируем тестовые данные (в реальном приложении здесь будет API запрос)
  useEffect(() => {
    setLoading(true)

    // Имитация загрузки данных
    setTimeout(() => {
      const now = Date.now()
      const mockCandles: CandleData[] = []

      let basePrice = 68000
      for (let i = 30; i >= 0; i--) {
        const time = now - i * 60 * 60 * 1000 // 1 час назад
        const change = (Math.random() - 0.5) * 2000
        const open = basePrice + change
        const high = open + Math.random() * 1000
        const low = open - Math.random() * 1000
        const close = low + Math.random() * (high - low)

        mockCandles.push({
          time,
          open,
          high,
          low,
          close,
          volume: Math.random() * 1000
        })

        basePrice = close
      }

      setCandles(mockCandles)
      setLoading(false)
    }, 1000)
  }, [symbol, selectedInterval])

  // Отрисовка графика
  useEffect(() => {
    if (!canvasRef.current || candles.length === 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Устанавливаем размер canvas
    const container = canvas.parentElement
    if (container) {
      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
    }

    const width = canvas.width
    const height = canvas.height
    const padding = { top: 30, right: 30, bottom: 40, left: 60 }
    const chartWidth = width - padding.left - padding.right
    const chartHeight = height - padding.top - padding.bottom

    // Очищаем canvas
    ctx.clearRect(0, 0, width, height)

    // Находим мин и макс для масштабирования
    const maxPrice = Math.max(...candles.map(c => c.high)) * 1.02
    const minPrice = Math.min(...candles.map(c => c.low)) * 0.98
    const priceRange = maxPrice - minPrice

    // Рисуем сетку
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 0.5
    ctx.beginPath()

    // Горизонтальные линии
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (i / 5) * chartHeight
      ctx.moveTo(padding.left, y)
      ctx.lineTo(padding.left + chartWidth, y)
    }

    // Вертикальные линии
    for (let i = 0; i <= 10; i++) {
      const x = padding.left + (i / 10) * chartWidth
      ctx.moveTo(x, padding.top)
      ctx.lineTo(x, padding.top + chartHeight)
    }
    ctx.stroke()

    // Рисуем свечи
    const candleWidth = chartWidth / candles.length * 0.8
    const candleSpacing = chartWidth / candles.length * 0.2

    candles.forEach((candle, index) => {
      const x = padding.left + index * (candleWidth + candleSpacing) + candleSpacing / 2

      const yOpen = padding.top + (1 - (candle.open - minPrice) / priceRange) * chartHeight
      const yClose = padding.top + (1 - (candle.close - minPrice) / priceRange) * chartHeight
      const yHigh = padding.top + (1 - (candle.high - minPrice) / priceRange) * chartHeight
      const yLow = padding.top + (1 - (candle.low - minPrice) / priceRange) * chartHeight

      const isBullish = candle.close >= candle.open
      ctx.fillStyle = isBullish ? '#22c55e' : '#ef4444'
      ctx.strokeStyle = isBullish ? '#22c55e' : '#ef4444'
      ctx.lineWidth = 1

      // Рисуем фитиль (high-low)
      ctx.beginPath()
      ctx.moveTo(x + candleWidth / 2, yHigh)
      ctx.lineTo(x + candleWidth / 2, yLow)
      ctx.stroke()

      // Рисуем тело свечи
      ctx.fillRect(x, Math.min(yOpen, yClose), candleWidth, Math.abs(yClose - yOpen))

      // Добавляем обводку для медвежьих свечей
      if (!isBullish) {
        ctx.strokeRect(x, Math.min(yOpen, yClose), candleWidth, Math.abs(yClose - yOpen))
      }
    })

    // Рисуем ценовые метки справа
    ctx.fillStyle = '#94a3b8'
    ctx.font = '12px monospace'
    ctx.textAlign = 'right'

    for (let i = 0; i <= 5; i++) {
      const price = minPrice + (i / 5) * priceRange
      const y = padding.top + (1 - i / 5) * chartHeight
      ctx.fillText(`$${price.toFixed(0)}`, padding.left - 10, y + 4)
    }

    // Рисуем временные метки снизу
    ctx.textAlign = 'center'
    const timeLabels = [0, 5, 10, 15, 20, 25]
    timeLabels.forEach((index) => {
      if (index < candles.length) {
        const x = padding.left + (index / candles.length) * chartWidth
        const date = new Date(candles[index].time)
        ctx.fillText(`${date.getHours()}:00`, x, height - 10)
      }
    })

  }, [candles])

  const intervals = ['1m', '5m', '15m', '30m', '1h', '4h', '1d']

  return (
    <div className="bg-[#1e293b] rounded-xl p-4 border border-[#334155]">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-white">
            {symbol} - Japanese Candlesticks
          </h3>
          <div className="flex bg-[#334155] rounded-lg p-1">
            {intervals.map((int) => (
              <button
                key={int}
                onClick={() => setSelectedInterval(int as any)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  selectedInterval === int
                    ? 'bg-[#3b82f6] text-white'
                    : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {int.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button className="p-2 hover:bg-[#334155] rounded-lg transition-colors">
            <ChevronLeft className="w-4 h-4 text-[#94a3b8]" />
          </button>
          <button className="p-2 hover:bg-[#334155] rounded-lg transition-colors">
            <RefreshCw className="w-4 h-4 text-[#94a3b8]" />
          </button>
          <button className="p-2 hover:bg-[#334155] rounded-lg transition-colors">
            <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
          </button>
        </div>
      </div>

      <div className="relative w-full h-[400px]">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-[#334155] border-t-[#3b82f6] rounded-full animate-spin" />
              <span className="text-[#94a3b8] text-sm">Loading chart data...</span>
            </div>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ display: 'block' }}
          />
        )}
      </div>

      <div className="mt-4 flex gap-4 text-sm text-[#94a3b8]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-[#22c55e] rounded-sm" />
          <span>Bullish</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-[#ef4444] border border-[#ef4444] rounded-sm" />
          <span>Bearish</span>
        </div>
        <div className="text-xs">
          Last price: ${candles[candles.length - 1]?.close.toFixed(2) || '0.00'}
        </div>
      </div>
    </div>
  )
}

export default CandlestickChart