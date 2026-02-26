import React from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface PriceCardProps {
  exchange: {
    id: string
    name: string
    color: string
  }
  price?: string
  timestamp?: number
}

const PriceCard: React.FC<PriceCardProps> = ({ exchange, price, timestamp }) => {
  const priceNum = price ? parseFloat(price) : 0
  const prevPrice = React.useRef<number>(priceNum)
  const [priceChange, setPriceChange] = React.useState<'up' | 'down' | null>(null)

  React.useEffect(() => {
    if (priceNum > prevPrice.current) {
      setPriceChange('up')
    } else if (priceNum < prevPrice.current) {
      setPriceChange('down')
    }

    const timer = setTimeout(() => setPriceChange(null), 500)
    prevPrice.current = priceNum

    return () => clearTimeout(timer)
  }, [priceNum])

  return (
    <div 
      className="bg-[#1e293b] rounded-xl p-4 border border-[#334155] hover:border-[#3b82f6] transition-all group"
      style={{ borderLeftColor: exchange.color, borderLeftWidth: '4px' }}
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-lg" style={{ color: exchange.color }}>
          {exchange.name}
        </h3>
        <div className={`w-2 h-2 rounded-full bg-green-400 animate-pulse`} />
      </div>

      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <div className="text-3xl font-mono font-bold text-white flex items-center gap-2">
            ${priceNum.toFixed(2)}
            {priceChange && (
              <span className={`text-sm ${priceChange === 'up' ? 'text-green-400' : 'text-red-400'}`}>
                {priceChange === 'up' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
              </span>
            )}
          </div>
          <div className="text-xs text-[#64748b] font-mono">
            {timestamp ? new Date(timestamp).toLocaleTimeString() + '.' + new Date(timestamp).getMilliseconds() : '--:--:---'}
          </div>
        </div>

        <div className="text-xs text-[#64748b] bg-[#334155] px-2 py-1 rounded">
          BTC/USDT
        </div>
      </div>
    </div>
  )
}

export default PriceCard