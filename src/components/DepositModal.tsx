import { useState } from 'react';
import { X, Copy, Check, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletAddress: string;
  onWalletChange: (address: string) => void;
  balance: number;
  onDeposit: (amount: number) => void;
}

export default function DepositModal({
  isOpen,
  onClose,
  walletAddress,
  onWalletChange,
  balance,
  onDeposit,
}: DepositModalProps) {
  const [amount, setAmount] = useState('');
  const [customAddress, setCustomAddress] = useState(walletAddress);
  const [copied, setCopied] = useState(false);
  const [showAddressInput, setShowAddressInput] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQuickAmount = (percent: number) => {
    const value = (balance * percent) / 100;
    setAmount(value.toString());
  };

  const handleDeposit = () => {
    const depositAmount = parseFloat(amount);
    if (depositAmount > 0 && depositAmount <= balance) {
      onDeposit(depositAmount);
      setAmount('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md border border-gray-700">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <QrCode className="w-6 h-6 text-green-400" />
            Пополнить
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-700 rounded-xl">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QR Code Section */}
        <div className="bg-white p-4 rounded-xl mb-6 flex flex-col items-center">
          <QRCodeSVG value={walletAddress} size={180} />
          <p className="text-gray-800 text-xs mt-2 text-center break-all max-w-[200px]">
            {walletAddress}
          </p>
        </div>

        {/* Copy Address Button */}
        <button
          onClick={handleCopy}
          className="w-full mb-4 p-3 bg-green-500/20 hover:bg-green-500/30 rounded-xl flex items-center justify-center gap-2 transition-all"
        >
          {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
          {copied ? 'Скопировано!' : 'Копировать адрес'}
        </button>

        {/* Change Address Section */}
        <div className="mb-4">
          {!showAddressInput ? (
            <button
              onClick={() => setShowAddressInput(true)}
              className="w-full p-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Изменить реквизиты
            </button>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                value={customAddress}
                onChange={(e) => setCustomAddress(e.target.value)}
                placeholder="Введите новый адрес"
                className="w-full p-3 bg-gray-900 rounded-xl border border-gray-700 focus:border-green-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onWalletChange(customAddress);
                    setShowAddressInput(false);
                  }}
                  className="flex-1 p-2 bg-green-500 rounded-xl text-sm"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => setShowAddressInput(false)}
                  className="flex-1 p-2 bg-gray-700 rounded-xl text-sm"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Demo Deposit Section */}
        <div className="border-t border-gray-700 pt-4">
          <p className="text-sm text-gray-400 mb-3">Демо пополнение (для теста):</p>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[25, 50, 75, 100].map((p) => (
              <button
                key={p}
                onClick={() => handleQuickAmount(p)}
                className="p-2 bg-gray-700 hover:bg-gray-600 rounded-xl text-sm transition-all"
              >
                {p}%
              </button>
            ))}
          </div>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Введите сумму"
            className="w-full p-3 bg-gray-900 rounded-xl border border-gray-700 focus:border-green-500 mb-3"
          />
          <button
            onClick={handleDeposit}
            disabled={!amount || parseFloat(amount) <= 0}
            className="w-full p-3 bg-green-500 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-bold transition-all"
          >
            Пополнить ${amount || 0}
          </button>
        </div>
      </div>
    </div>
  );
}