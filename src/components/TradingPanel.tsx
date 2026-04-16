import { useState } from 'react';
import { Calculator, TrendingUp, TrendingDown } from 'lucide-react';
import { Asset } from '../types';

interface TradingPanelProps {
  currentPrice: number;
  balance: number;
  position: number;
  avgPrice: number;
  onBuy: (amount: number) => void;
  onSell: (amount: number) => void;
  onClosePosition: () => void;
  selectedAsset: Asset;
}

export default function TradingPanel({
  currentPrice,
  balance,
  position,
  avgPrice,
  onBuy,
  onSell,
  onClosePosition,
  selectedAsset,
}: TradingPanelProps) {
  const [amount, setAmount] = useState<string>('');
  const [selectedPercent, setSelectedPercent] = useState<number | null>(null);

  const numAmount = parseFloat(amount) || 0;
  const totalCost = numAmount * currentPrice;
  const canBuy = totalCost <= balance && numAmount > 0;
  const canSell = numAmount <= position * currentPrice && numAmount > 0;

  const pnl = position > 0 ? (currentPrice - avgPrice) * position : 0;
  const pnlPercent = avgPrice > 0 ? ((currentPrice - avgPrice) / avgPrice) * 100 : 0;

  const handlePercentClick = (percent: number) => {
    setSelectedPercent(percent);
    if (percent === 25 || percent === 50 || percent === 75 || percent === 100) {
      // Calculate max buy amount based on balance percentage
      const maxBuy = balance * (percent / 100) / currentPrice;
      setAmount(maxBuy.toFixed(6));
    }
  };

  const handleCustomAmountChange = (value: string) => {
    setAmount(value);
    setSelectedPercent(null);
  };

  // Calculate quantity for display
  const quantity = numAmount > 0 ? numAmount : 0;

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-4 border border-gray-700/50 space-y-4">
      {/* Amount Input */}
      <div>
        <label className="text-sm text-gray-400 mb-2 block flex items-center gap-2">
          <Calculator className="w-4 h-4" /> Точная сумма
        </label>
        <div className="relative">
          <input
            type="number"
            value={amount}
            onChange={(e) => handleCustomAmountChange(e.target.value)}
            placeholder="0.00"
            className="w-full bg-gray-700/50 border border-gray-600 rounded-xl p-3 pr-16 text-white focus:border-blue-500 focus:outline-none"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {selectedAsset.symbol}
          </span>
        </div>
        {quantity > 0 && (
          <div className="text-xs text-gray-400 mt-1 text-right">
            = ${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        )}
      </div>

      {/* Quick Percent Buttons */}
      <div className="grid grid-cols-4 gap-2">
        {[25, 50, 75, 100].map((percent) => (
          <button
            key={percent}
            onClick={() => handlePercentClick(percent)}
            className={`py-2 rounded-lg text-sm transition-all ${
              selectedPercent === percent
                ? 'bg-blue-500 text-white'
                : 'bg-gray-700/30 hover:bg-gray-600/30'
            }`}
          >
            {percent}%
          </button>
        ))}
      </div>

      {/* Trading Amounts Display */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-gray-700/20 rounded-lg p-2">
          <div className="text-gray-400">Макс. покупка</div>
          <div className="font-medium">
            {(balance / currentPrice).toFixed(6)} {selectedAsset.symbol}
          </div>
        </div>
        <div className="bg-gray-700/20 rounded-lg p-2">
          <div className="text-gray-400">Макс. продажа</div>
          <div className="font-medium">
            {position.toFixed(6)} {selectedAsset.symbol}
          </div>
        </div>
      </div>

      {/* PnL Display */}
      {position > 0 && (
        <div className={`rounded-xl p-3 border ${
          pnl >= 0 
            ? 'bg-green-500/10 border-green-500/30' 
            : 'bg-red-500/10 border-red-500/30'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-400">P&L позиции</div>
              <div className={`font-bold ${pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({pnlPercent.toFixed(2)}%)
              </div>
            </div>
            {pnl >= 0 ? (
              <TrendingUp className="w-6 h-6 text-green-400" />
            ) : (
              <TrendingDown className="w-6 h-6 text-red-400" />
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => canBuy && onBuy(totalCost)}
            disabled={!canBuy}
            className={`py-3 rounded-xl font-bold transition-all ${
              canBuy
                ? 'bg-green-500 hover:bg-green-600 text-white'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            Купить
          </button>
          <button
            onClick={() => canSell && onSell(totalCost)}
            disabled={!canSell}
            className={`py-3 rounded-xl font-bold transition-all ${
              canSell
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            Продать
          </button>
        </div>

        {/* Close Position Button */}
        {position > 0 && (
          <button
            onClick={onClosePosition}
            className="w-full py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 rounded-xl font-bold transition-all"
          >
            Закрыть позицию ({position.toFixed(4)} {selectedAsset.symbol})
          </button>
        )}
      </div>
    </div>
  );
}