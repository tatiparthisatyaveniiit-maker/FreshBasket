import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Plus, Minus, Eye } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatINR, formatQty, getQtyStep, getUnitLabelText, handleImageError, resolveImageUrl } from '../../lib/format';
import { StockBadge } from '../common/StatusBadge';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const unitLabel = product.unitLabel || 'kg';
  const step = getQtyStep(unitLabel);
  const [qty, setQty] = useState(1);

  const available = product.inStock && product.isAvailable && product.stockKg > 0;

  const decrease = (e) => {
    e.preventDefault();
    setQty((v) => Math.max(step, Math.round((v - step) * 10) / 10));
  };

  const increase = (e) => {
    e.preventDefault();
    setQty((v) => Math.min(product.stockKg, Math.round((v + step) * 10) / 10));
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!available) return;
    const res = addItem(product, qty);
    if (res.ok) {
      showToast(`Added ${formatQty(qty, unitLabel)} ${product.name} to your basket`);
    } else if (res.capped) {
      showToast(`Maximum available stock (${formatQty(product.stockKg, unitLabel)}) already in cart`, 'info');
    }
  };

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors duration-200 ${
        available
          ? 'border-slate-200 hover:border-fresh-300'
          : 'border-slate-200 opacity-80'
      }`}
    >
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-cream-100">
        <img
          src={resolveImageUrl(product.imageUrl, unitLabel)}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover ${
            available ? '' : 'grayscale-[45%]'
          }`}
          onError={(e) => handleImageError(e, unitLabel)}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-fresh-900">
            {product.category}
          </span>
        </div>
        <div className="absolute right-3 top-3">
          <StockBadge inStock={available} isLowStock={product.isLowStock} stockKg={product.stockKg} />
        </div>
        {!available && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35">
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 shadow">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/product/${product.slug}`} className="group/title min-w-0">
            <h3 className="font-display text-base font-bold leading-snug text-slate-900 transition group-hover/title:text-fresh-700">
              {product.name}
            </h3>
          </Link>
          <div className="shrink-0 text-right">
            <p className="text-lg font-extrabold text-fresh-700">{formatINR(product.pricePerKg)}</p>
            <p className="text-[11px] font-medium text-slate-500">per {getUnitLabelText(unitLabel)}</p>
          </div>
        </div>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {product.description}
        </p>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Stock:{' '}
            <strong className={available ? 'text-slate-800' : 'text-rose-600'}>
              {formatQty(product.stockKg, unitLabel)}
            </strong>
          </span>
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-fresh-700 hover:underline"
          >
            <Eye className="h-3.5 w-3.5" /> Details
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
          {available ? (
            <>
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-cream-50 p-0.5">
                <button
                  type="button"
                  onClick={decrease}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-fresh-700"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[54px] text-center text-xs font-bold text-slate-900">
                  {formatQty(qty, unitLabel)}
                </span>
                <button
                  type="button"
                  onClick={increase}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition hover:bg-white hover:text-fresh-700"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleAdd}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-fresh-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-fresh-700"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center rounded-full bg-slate-100 py-2 text-xs font-bold text-slate-400"
            >
              Currently Unavailable
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
