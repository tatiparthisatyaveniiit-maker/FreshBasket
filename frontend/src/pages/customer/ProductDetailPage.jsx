import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  MapPin,
  ShieldCheck,
  Clock,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  EXPECTED_DELIVERY_TIME,
  formatINR,
  formatQty,
  getQtyStep,
  getUnitLabelText,
  handleImageError,
  resolveImageUrl,
} from '../../lib/format';
import { StockBadge } from '../../components/common/StatusBadge';
import ProductCard from '../../components/customer/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem, setDrawerOpen } = useCart();
  const { showToast } = useToast();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    apiRequest(`/products/${slug}`)
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related || []);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fresh-600" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900">Fruit not found</h1>
        <p className="mt-2 text-sm text-slate-500">This item may have been removed or renamed.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Back to Shop
        </Link>
      </div>
    );
  }

  const unitLabel = product.unitLabel || 'kg';
  const step = getQtyStep(unitLabel);
  const available = product.inStock && product.isAvailable && product.stockKg > 0;
  const stockPercent = Math.min(100, Math.round((product.stockKg / 30) * 100));

  const handleAddToCart = () => {
    if (!available) return;
    const res = addItem(product, qty);
    if (res.ok) {
      showToast(`Added ${formatQty(qty, unitLabel)} ${product.name} to your basket`);
      setDrawerOpen(true);
    } else if (res.capped) {
      showToast(`Only ${formatQty(product.stockKg, unitLabel)} available in stock`, 'info');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-fresh-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Shop
      </Link>

      <div className="mt-6 grid gap-10 rounded-[2rem] border border-fresh-100 bg-white p-6 shadow-card lg:grid-cols-2 lg:p-10">
        <div className="overflow-hidden rounded-3xl bg-cream-100">
          <img
            src={resolveImageUrl(product.imageUrl, unitLabel)}
            alt={product.name}
            className="aspect-square w-full object-cover"
            onError={(e) => handleImageError(e, unitLabel)}
          />
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-fresh-50 px-3 py-1 text-xs font-bold text-fresh-700">
              {product.category}
            </span>
            <StockBadge inStock={available} isLowStock={product.isLowStock} stockKg={product.stockKg} />
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold text-fresh-950">{product.name}</h1>

          {product.origin && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-fresh-600" />
              Sourced from {product.origin}
            </p>
          )}

          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold text-fresh-700">
              {formatINR(product.pricePerKg)}
            </span>
            <span className="text-sm font-semibold text-slate-500">/ {getUnitLabelText(unitLabel)}</span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base">
            {product.description}
          </p>

          {/* Stock meter */}
          <div className="mt-6 rounded-2xl bg-cream-100 p-4">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600">Current Shop Stock</span>
              <span className={available ? 'text-fresh-700' : 'text-rose-600'}>
                {available ? `${formatQty(product.stockKg, unitLabel)} available` : 'Out of stock'}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${
                  !available
                    ? 'bg-rose-400'
                    : product.isLowStock
                    ? 'bg-amber-400'
                    : 'bg-fresh-500'
                }`}
                style={{ width: `${stockPercent}%` }}
              />
            </div>
          </div>

          {/* Quantity & CTA */}
          <div className="mt-7 flex flex-wrap items-center gap-4">
            {available ? (
              <>
                <div className="inline-flex items-center rounded-full border border-slate-200 bg-cream-50 p-1">
                  <button
                    type="button"
                    onClick={() => setQty((v) => Math.max(step, Math.round((v - step) * 10) / 10))}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-white"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[78px] text-center text-sm font-extrabold text-slate-900">
                    {formatQty(qty, unitLabel)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((v) => Math.min(product.stockKg, Math.round((v + step) * 10) / 10))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-primary flex-1 py-3.5 text-base"
                >
                  <ShoppingBag className="h-5 w-5" />
                  Add to Basket — {formatINR(product.pricePerKg * qty)}
                </button>
              </>
            ) : (
              <div className="w-full rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700">
                This item is currently out of stock. Check back soon!
              </div>
            )}
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 text-xs text-slate-600 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-fresh-600" />
              <span>Expected Delivery: <strong>{EXPECTED_DELIVERY_TIME}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-fresh-600" />
              <span>Cash on Delivery accepted</span>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold text-fresh-950">You might also enjoy</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
