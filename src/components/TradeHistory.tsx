import { History } from 'lucide-react';
import { Trade } from '../types';

interface TradeHistoryProps {
  trades: Trade[];
}

export default function TradeHistory({ trades }: TradeHistoryProps) {
  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-4 border border-gray-700/50">
      <h3 className="text-white font-semibold text-lg flex items-center gap-2 mb-4">
        <History className="w-5 h-5" /> История сделок
      </h3>
      
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {trades.length === 0 ? (
          <div className="text-gray-500 text-center py-8">
            Нет сделок
          </div>
        ) : (
          trades.map((trade) => (
            <div
              key={trade.id}
              className={`flex items-center justify-between p-3 rounded-xl ${
                trade.type === 'buy' ? 'bg-green-500/10' : 'bg-red-500/10'
              } border ${
                trade.type === 'buy' ? 'border-green-500/30' : 'border-red-500/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`text-2xl ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                  {trade.type === 'buy' ? '📈' : '📉'}
                </div>
                <div>
                  <div className={`font-semibold ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                    {trade.type === 'buy' ? 'Покупка' : 'Продажа'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {trade.time} • {trade.asset}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-white font-medium">${trade.amount.toFixed(2)}</div>
                <div className="text-gray-400 text-sm">${trade.price.toFixed(2)}</div>
                {trade.profit !== undefined && (
                  <div className={`text-sm ${trade.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {trade.profit >= 0 ? '+' : ''}${trade.profit.toFixed(2)}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}