import { useRef, useEffect } from 'react';

interface ChartProps {
  data?: PricePoint[];
  priceHistory?: number[];
  currentPrice: number;
}

interface PricePoint {
  time: number;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export default function Chart({ priceHistory = [], currentPrice }: ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Convert priceHistory to PricePoint format for compatibility
  const data: PricePoint[] = priceHistory.length > 0 
    ? priceHistory.map((price, index) => ({
        time: index,
        price,
        open: price * 0.998,
        high: price * 1.005,
        low: price * 0.995,
        close: price,
      }))
    : [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, right: 60, bottom: 30, left: 10 };

    // Clear canvas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    if (data.length === 0) {
      // Draw empty state
      ctx.fillStyle = '#64748b';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Ожидание данных...', width / 2, height / 2);
      return;
    }

    const prices = data.map(d => d.close);
    const minPrice = Math.min(...prices) * 0.995;
    const maxPrice = Math.max(...prices) * 1.005;
    const priceRange = maxPrice - minPrice || 1;

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Draw grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartHeight * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const price = maxPrice - (priceRange * i) / 4;
      ctx.fillStyle = '#64748b';
      ctx.font = '10px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('$' + price.toFixed(0), width - padding.right + 5, y + 3);
    }

    // Draw candle sticks
    const candleWidth = Math.max(2, chartWidth / data.length - 2);
    
    data.forEach((candle, i) => {
      const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
      
      // Wick
      const highY = padding.top + ((maxPrice - candle.high) / priceRange) * chartHeight;
      const lowY = padding.top + ((maxPrice - candle.low) / priceRange) * chartHeight;
      
      ctx.strokeStyle = candle.close >= candle.open ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + candleWidth / 2, highY);
      ctx.lineTo(x + candleWidth / 2, lowY);
      ctx.stroke();

      // Candle body
      const openY = padding.top + ((maxPrice - candle.open) / priceRange) * chartHeight;
      const closeY = padding.top + ((maxPrice - candle.close) / priceRange) * chartHeight;
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(1, Math.abs(closeY - openY));

      ctx.fillStyle = candle.close >= candle.open ? '#22c55e' : '#ef4444';
      ctx.fillRect(x, bodyTop, candleWidth, bodyHeight);
    });

    // Draw current price line
    const currentY = padding.top + ((maxPrice - currentPrice) / priceRange) * chartHeight;
    
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding.left, currentY);
    ctx.lineTo(width - padding.right, currentY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current price label
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(width - padding.right, currentY);
    ctx.lineTo(width - padding.right + 8, currentY - 6);
    ctx.lineTo(width - padding.right + 8, currentY + 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'right';
    ctx.fillText('$' + currentPrice.toFixed(2), width - padding.right - 8, currentY + 4);

  }, [data, currentPrice]);

  return (
    <div className="w-full h-64 sm:h-80">
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}