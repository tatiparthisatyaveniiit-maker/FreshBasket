import { ORDER_STATUS_META } from '../../lib/format';

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {status}
    </span>
  );
}

export function StockBadge({ inStock, isLowStock, stockKg }) {
  if (!inStock || Number(stockKg) <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Out of Stock
      </span>
    );
  }
  if (isLowStock) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-sun-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-fresh-200 bg-fresh-50 px-2.5 py-0.5 text-xs font-semibold text-fresh-700">
      <span className="h-1.5 w-1.5 rounded-full bg-fresh-500" />
      In Stock
    </span>
  );
}
