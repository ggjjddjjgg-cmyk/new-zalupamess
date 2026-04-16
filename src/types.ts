export interface PricePoint {
  time: number;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Trade {
  id: number;
  type: 'buy' | 'sell';
  amount: number;
  price: number;
  asset: string;
  time: string;
  profit?: number;
}

export interface Position {
  amount: number;
  avgPrice: number;
}

export interface Asset {
  id: string;
  name: string;
  symbol: string;
  icon: string;
  color: string;
}

export type WithdrawalMethod = 'card' | 'crypto' | 'bank';

export interface WithdrawalRequest {
  method: WithdrawalMethod;
  amount: number;
  details: string;
  status: 'pending' | 'completed' | 'rejected';
  estimatedTime: number;
}