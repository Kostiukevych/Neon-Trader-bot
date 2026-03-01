import React from 'react';
import './MarketMonitor.css';

interface MarketPulseData {
  exchange: string;
  symbol: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: number;
}

interface MarketMonitorProps {
  marketPulse: MarketPulseData[];
  profitThreshold: number;
}

const MarketMonitor: React.FC<MarketMonitorProps> = ({ marketPulse, profitThreshold }) => {
  // Функция для определения цвета спреда
  const getSpreadColor = (spread: number): string => {
    if (spread < 0) return 'negative';
    if (spread < profitThreshold) return 'below-threshold';
    return 'positive';
  };

  // Форматирование времени
  const formatTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="market-monitor">
      <div className="monitor-header">
        <h3 className="neon-text">📡 LIVE MARKET PULSE</h3>
        <span className="monitor-badge">REAL-TIME</span>
      </div>

      <div className="monitor-content">
        {marketPulse.length === 0 ? (
          <div className="monitor-placeholder">
            <div className="loader-small"></div>
            <p>Ожидание данных от бирж...</p>
          </div>
        ) : (
          <div className="flow-list">
            {marketPulse.slice(0, 20).map((item, index) => (
              <div key={`${item.symbol}-${item.timestamp}-${index}`} className="flow-item">
                <div className="flow-item-header">
                  <span className="pair-name neon-pair">{item.symbol}</span>
                  <span className="exchange-name">{item.exchange}</span>
                  <span className="flow-time">{formatTime(item.timestamp)}</span>
                </div>

                <div className="flow-details">
                  <div className="flow-detail">
                    <span className="detail-label">ASK:</span>
                    <span className="detail-value neon-text">${item.ask.toFixed(2)}</span>
                  </div>
                  <div className="flow-detail">
                    <span className="detail-label">BID:</span>
                    <span className="detail-value neon-text">${item.bid.toFixed(2)}</span>
                  </div>
                  <div className="flow-detail">
                    <span className="detail-label">SPREAD:</span>
                    <span className={`detail-value ${getSpreadColor(item.spread)}`}>
                      {item.spread.toFixed(3)}%
                    </span>
                  </div>
                </div>

                <div className="flow-indicator">
                  <div className={`spread-indicator ${getSpreadColor(item.spread)}`}></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketMonitor;