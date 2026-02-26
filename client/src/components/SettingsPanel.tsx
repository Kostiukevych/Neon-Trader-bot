import React, { useState } from 'react'
import { X, Settings, Globe, Image, BarChart3, LogOut, ChevronRight, Bell, Shield, Database, Wifi } from 'lucide-react'

interface SettingsPanelProps {
  onClose: () => void
  backgroundImage: string | null
  onBackgroundChange: (image: string | null) => void
  brightness: number
  onBrightnessChange: (value: number) => void
  exchanges: Array<{ id: string; name: string; color: string }>
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  onClose,
  backgroundImage,
  onBackgroundChange,
  brightness,
  onBrightnessChange,
  exchanges
}) => {
  const [activeSection, setActiveSection] = useState<string>('main')
  const [selectedExchanges, setSelectedExchanges] = useState<Set<string>>(
    new Set(exchanges.map(e => e.id))
  )
  const [logs, setLogs] = useState<Array<{ time: string; message: string; type: 'info' | 'error' | 'success' }>>([
    { time: '12:34:56.789', message: 'WebSocket connected to server', type: 'success' },
    { time: '12:34:57.123', message: 'Bybit ticker stream started', type: 'info' },
    { time: '12:34:57.456', message: 'MEXC ticker stream started', type: 'info' },
    { time: '12:34:58.001', message: 'Coinbase ticker stream started', type: 'info' },
    { time: '12:35:01.234', message: 'Price update received from 8 exchanges', type: 'success' },
  ])

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        onBackgroundChange(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const toggleExchange = (exchangeId: string) => {
    const newSelected = new Set(selectedExchanges)
    if (newSelected.has(exchangeId)) {
      newSelected.delete(exchangeId)
    } else {
      newSelected.add(exchangeId)
    }
    setSelectedExchanges(newSelected)
  }

  const renderMainMenu = () => (
    <div className="space-y-2">
      <button
        onClick={() => setActiveSection('exchanges')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">Exchange Settings</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>

      <button
        onClick={() => setActiveSection('background')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <Image className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">Background Settings</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>

      <button
        onClick={() => setActiveSection('charts')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <BarChart3 className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">Chart Settings</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>

      <button
        onClick={() => setActiveSection('notifications')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">Notifications</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>

      <button
        onClick={() => setActiveSection('security')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">Security</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>

      <button
        onClick={() => setActiveSection('logs')}
        className="w-full flex items-center justify-between p-3 bg-[#334155] hover:bg-[#3b4252] rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-[#3b82f6]" />
          <span className="font-medium">System Logs</span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
      </button>
    </div>
  )

  const renderExchangeSettings = () => (
    <div>
      <button
        onClick={() => setActiveSection('main')}
        className="mb-4 text-[#3b82f6] hover:text-[#8b5cf6] transition-colors flex items-center gap-2"
      >
        ← Back to Settings
      </button>

      <h3 className="text-lg font-semibold mb-4 text-white">Exchange Settings</h3>

      <div className="space-y-2">
        {exchanges.map((exchange) => (
          <label
            key={exchange.id}
            className="flex items-center justify-between p-3 bg-[#334155] rounded-lg cursor-pointer hover:bg-[#3b4252] transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: exchange.color }} />
              <span>{exchange.name}</span>
            </div>
            <input
              type="checkbox"
              checked={selectedExchanges.has(exchange.id)}
              onChange={() => toggleExchange(exchange.id)}
              className="w-4 h-4 accent-[#3b82f6]"
            />
          </label>
        ))}
      </div>

      <button className="mt-4 w-full p-2 bg-[#3b82f6] text-white rounded-lg hover:bg-[#2563eb] transition-colors">
        Save Changes
      </button>
    </div>
  )

  const renderBackgroundSettings = () => (
    <div>
      <button
        onClick={() => setActiveSection('main')}
        className="mb-4 text-[#3b82f6] hover:text-[#8b5cf6] transition-colors flex items-center gap-2"
      >
        ← Back to Settings
      </button>

      <h3 className="text-lg font-semibold mb-4 text-white">Background Settings</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2 text-[#94a3b8]">
            Upload Background Image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="w-full p-2 bg-[#334155] rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#3b82f6] file:text-white hover:file:bg-[#2563eb]"
          />
        </div>

        {backgroundImage && (
          <button
            onClick={() => onBackgroundChange(null)}
            className="text-sm text-red-400 hover:text-red-300"
          >
            Remove Background
          </button>
        )}

        <div>
          <label className="block text-sm font-medium mb-2 text-[#94a3b8]">
            Brightness: {brightness}%
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={brightness}
            onChange={(e) => onBrightnessChange(parseInt(e.target.value))}
            className="w-full h-2 bg-[#334155] rounded-lg appearance-none cursor-pointer accent-[#3b82f6]"
          />
        </div>
      </div>
    </div>
  )

  const renderLogs = () => (
    <div>
      <button
        onClick={() => setActiveSection('main')}
        className="mb-4 text-[#3b82f6] hover:text-[#8b5cf6] transition-colors flex items-center gap-2"
      >
        ← Back to Settings
      </button>

      <h3 className="text-lg font-semibold mb-4 text-white">System Logs</h3>

      <div className="bg-[#0f172a] rounded-lg p-4 font-mono text-xs h-96 overflow-y-auto">
        {logs.map((log, index) => (
          <div key={index} className="py-1 border-b border-[#334155] last:border-0">
            <span className="text-[#64748b]">{log.time}</span>{' '}
            <span className={
              log.type === 'error' ? 'text-red-400' :
              log.type === 'success' ? 'text-green-400' :
              'text-[#94a3b8]'
            }>
              {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-end">
      <div className="w-full max-w-md bg-[#1e293b] h-full overflow-y-auto border-l border-[#334155]">
        <div className="p-4 border-b border-[#334155] flex justify-between items-center sticky top-0 bg-[#1e293b] z-10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#3b82f6]" />
            Settings
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#334155] rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-[#94a3b8]" />
          </button>
        </div>

        <div className="p-4">
          {activeSection === 'main' && renderMainMenu()}
          {activeSection === 'exchanges' && renderExchangeSettings()}
          {activeSection === 'background' && renderBackgroundSettings()}
          {activeSection === 'logs' && renderLogs()}
        </div>
      </div>
    </div>
  )
}

export default SettingsPanel