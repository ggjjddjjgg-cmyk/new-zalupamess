import { X, TrendingUp, Activity, Play, Pause } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
  trend: number;
  setTrend: (value: number) => void;
  volatility: number;
  setVolatility: (value: number) => void;
  autoMode: boolean;
  setAutoMode: (value: boolean) => void;
  walletAddress?: string;
  setWalletAddress?: (value: string) => void;
  currentPrice: number;
  setCurrentPrice: (value: number) => void;
}

export default function SettingsModal({
  onClose,
  trend,
  setTrend,
  volatility,
  setVolatility,
  autoMode,
  setAutoMode,
  walletAddress = '',
  setWalletAddress,
  currentPrice,
  setCurrentPrice,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl w-full max-w-md border border-gray-700/50 max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-700/50 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            ⚙️ Настройки рынка
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700/50 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-6">
          {/* Manual Price Control */}
          <div>
            <label className="text-sm text-gray-400 mb-2 block">
              Текущая цена ($)
            </label>
            <input
              type="number"
              value={currentPrice}
              onChange={(e) => setCurrentPrice(Number(e.target.value))}
              className="w-full bg-gray-700/50 border border-gray-600 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none"
              step="0.01"
              min="0.01"
            />
          </div>

          {/* Trend */}
          <div>
            <label className="text-sm text-gray-400 mb-2 block flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Тренд: {trend > 0 ? '+' : ''}{trend}%
            </label>
            <input
              type="range"
              min="-5"
              max="5"
              step="0.5"
              value={trend}
              onChange={(e) => setTrend(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>-5% 📉</span>
              <span>0</span>
              <span>+5% 📈</span>
            </div>
          </div>

          {/* Volatility */}
          <div>
            <label className="text-sm text-gray-400 mb-2 block flex items-center gap-2">
              <Activity className="w-4 h-4" /> Волатильность: {volatility}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={volatility}
              onChange={(e) => setVolatility(Number(e.target.value))}
              className="w-full accent-purple-500"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Спокойно</span>
              <span>Хаос</span>
            </div>
          </div>

          {/* Wallet Address */}
          {walletAddress !== undefined && setWalletAddress !== undefined && (
            <div className="bg-gray-700/30 rounded-xl p-4">
              <label className="text-sm text-gray-400 mb-2 block">
                Реквизиты счёта (для QR)
              </label>
              <input
                type="text"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                className="w-full p-3 bg-gray-900 rounded-xl border border-gray-600 focus:border-blue-500"
                placeholder="Введите реквизиты счёта"
              />
            </div>
          )}

          {/* Auto Mode Toggle */}
          <div className="flex items-center justify-between bg-gray-700/30 rounded-xl p-4">
            <div>
              <div className="font-medium">Авто-режим</div>
              <div className="text-xs text-gray-400">Автоматическое движение цены</div>
            </div>
            <button
              onClick={() => setAutoMode(!autoMode)}
              className={`p-3 rounded-xl transition-all ${
                autoMode 
                  ? 'bg-green-500 text-white' 
                  : 'bg-gray-600 text-gray-400'
              }`}
            >
              {autoMode ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setCurrentPrice(currentPrice * 1.1)}
              className="bg-green-500/20 hover:bg-green-500/30 text-green-400 py-3 px-4 rounded-xl transition-all border border-green-500/30"
            >
              📈 PUMP +10%
            </button>
            <button
              onClick={() => setCurrentPrice(currentPrice * 0.9)}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 py-3 px-4 rounded-xl transition-all border border-red-500/30"
            >
              📉 DUMP -10%
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}