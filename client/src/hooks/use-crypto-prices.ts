import { useState, useEffect } from 'react'

interface PriceData {
  exchange: string
  price: string
  timestamp: number
}

export const useCryptoPrices = () => {
  const [prices, setPrices] = useState<Record<string, PriceData>>({})

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`)

    ws.onmessage = (event) => {
      try {
        const data: PriceData = JSON.parse(event.data)
        setPrices(prev => ({
          ...prev,
          [data.exchange]: data
        }))
      } catch (e) {
        console.error('Error parsing message:', e)
      }
    }

    return () => ws.close()
  }, [])

  return prices
}