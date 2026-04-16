import { useState } from 'react';
import { X, CreditCard, Building, Clock, CheckCircle, TrendingUp } from 'lucide-react';

interface WithdrawalModalProps {
  balance: number;
  onClose: () => void;
}

type WithdrawalMethod = 'card' | 'broker' | 'bank';
type WithdrawalStatus = 'form' | 'details' | 'pending' | 'completed';

interface Method {
  id: WithdrawalMethod;
  name: string;
  icon: React.ReactNode;
  color: string;
}

const METHODS: Method[] = [
  { id: 'card', name: 'Банковская карта', icon: <CreditCard className="w-6 h-6" />, color: 'from-blue-500 to-blue-600' },
  { id: 'broker', name: 'Брокерский счёт', icon: <TrendingUp className="w-6 h-6" />, color: 'from-orange-500 to-orange-600' },
  { id: 'bank', name: 'Банковский счёт', icon: <Building className="w-6 h-6" />, color: 'from-green-500 to-green-600' },
];

export default function WithdrawalModal({ balance, onClose }: WithdrawalModalProps) {
  const [step, setStep] = useState<WithdrawalStatus>('form');
  const [selectedMethod, setSelectedMethod] = useState<WithdrawalMethod | null>(null);
  const [amount, setAmount] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleMethodSelect = (method: WithdrawalMethod) => {
    setSelectedMethod(method);
    setDetails('');
    setError('');
  };

  const handleContinue = () => {
    if (!selectedMethod) {
      setError('Выберите способ вывода');
      return;
    }

    const withdrawAmount = Number(amount);
    if (!withdrawAmount || withdrawAmount <= 0) {
      setError('Введите сумму');
      return;
    }
    if (withdrawAmount > balance) {
      setError('Недостаточно средств');
      return;
    }

    if (!details.trim()) {
      setStep('details');
    } else {
      submitWithdrawal();
    }
  };

  const submitWithdrawal = () => {
    if (!details.trim()) {
      setError('Заполните реквизиты');
      return;
    }
    setStep('pending');
    
    // Simulate processing
    setTimeout(() => {
      setStep('completed');
    }, 5000);
  };

  const renderForm = () => (
    <div className="space-y-6">
      <div>
        <label className="text-sm text-gray-400 mb-2 block">Доступно к выводу</label>
        <div className="text-2xl font-bold text-green-400">
          ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </div>
      </div>

      <div>
        <label className="text-sm text-gray-400 mb-2 block">Сумма вывода</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="w-full bg-gray-700/50 border border-gray-600 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none"
        />
        <div className="flex gap-2 mt-2">
          {[25, 50, 75, 100].map((percent) => (
            <button
              key={percent}
              onClick={() => setAmount(String(balance * percent / 100))}
              className="flex-1 bg-gray-700/30 hover:bg-gray-600/30 rounded-lg py-2 text-xs transition-all"
            >
              {percent}%
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm text-gray-400 mb-2 block">Способ вывода</label>
        <div className="space-y-2">
          {METHODS.map((method) => (
            <button
              key={method.id}
              onClick={() => handleMethodSelect(method.id)}
              className={`w-full flex items-center gap-3 p-4 rounded-xl transition-all ${
                selectedMethod === method.id
                  ? 'bg-gradient-to-r ' + method.color + ' text-white'
                  : 'bg-gray-700/30 hover:bg-gray-600/30'
              }`}
            >
              {method.icon}
              <span>{method.name}</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleContinue}
        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 py-3 rounded-xl font-bold transition-all"
      >
        Продолжить
      </button>
    </div>
  );

  const renderDetails = () => {
    const placeholders: Record<WithdrawalMethod, string> = {
      card: 'Номер карты (16 цифр)',
      broker: 'Номер брокерского счёта',
      bank: 'Номер счёта / IBAN',
    };

    return (
      <div className="space-y-6">
        <div>
          <label className="text-sm text-gray-400 mb-2 block">
            Реквизиты для вывода
          </label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={placeholders[selectedMethod!]}
            className="w-full bg-gray-700/50 border border-gray-600 rounded-xl p-3 text-white focus:border-blue-500 focus:outline-none h-24 resize-none"
          />
        </div>

        <div className="bg-gray-700/30 rounded-xl p-4">
          <div className="flex justify-between mb-2">
            <span className="text-gray-400">Сумма:</span>
            <span>${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between mb-2">
            <span className="text-gray-400">Комиссия (13%):</span>
            <span className="text-red-400">-${(Number(amount) * 0.13).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>К получению:</span>
            <span className="text-green-400">${(Number(amount) * 0.87).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setStep('form')}
            className="flex-1 bg-gray-600 hover:bg-gray-500 py-3 rounded-xl font-bold transition-all"
          >
            Назад
          </button>
          <button
            onClick={submitWithdrawal}
            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 py-3 rounded-xl font-bold transition-all"
          >
            Вывести
          </button>
        </div>
      </div>
    );
  };

  const renderPending = () => (
    <div className="text-center py-8">
      <div className="w-20 h-20 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
        <Clock className="w-10 h-10 text-yellow-400 animate-pulse" />
      </div>
      <h3 className="text-xl font-bold mb-2">Ожидание обработки</h3>
      <p className="text-gray-400 mb-4">
        Заявка на вывод создана. Комиссия 13% будет возвращена на счёт после обработки.
      </p>
      <div className="bg-gray-700/30 rounded-xl p-4 mb-4">
        <div className="text-sm text-gray-400 mb-1">Комиссия (вернётся на счёт)</div>
        <div className="text-yellow-400 font-bold text-lg">+${(Number(amount) * 0.13).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
      </div>
      <div className="bg-gray-700/30 rounded-xl p-4 inline-block">
        <div className="text-sm text-gray-400">Статус</div>
        <div className="text-yellow-400 font-bold">⏳ Ожидание</div>
      </div>
    </div>
  );

  const renderCompleted = () => (
    <div className="text-center py-8">
      <div className="w-20 h-20 mx-auto mb-4 bg-green-500/20 rounded-full flex items-center justify-center">
        <CheckCircle className="w-10 h-10 text-green-400" />
      </div>
      <h3 className="text-xl font-bold mb-2">Вывод успешен!</h3>
      <p className="text-gray-400 mb-4">
        Средства зачислены. Комиссия 13% возвращена на счёт.
      </p>
      <div className="bg-gray-700/30 rounded-xl p-4 mb-4">
        <div className="text-sm text-gray-400 mb-1">Комиссия возвращена</div>
        <div className="text-green-400 font-bold text-lg">+${(Number(amount) * 0.13).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
      </div>
      <button
        onClick={onClose}
        className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 py-3 rounded-xl font-bold transition-all"
      >
        Закрыть
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl w-full max-w-md border border-gray-700/50">
        <div className="p-4 border-b border-gray-700/50 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            💰 Вывод средств
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700/50 rounded-xl transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          {step === 'form' && renderForm()}
          {step === 'details' && renderDetails()}
          {step === 'pending' && renderPending()}
          {step === 'completed' && renderCompleted()}
        </div>
      </div>
    </div>
  );
}