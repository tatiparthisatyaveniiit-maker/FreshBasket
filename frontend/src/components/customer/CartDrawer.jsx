import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBasket, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import {
  EXPECTED_DELIVERY_TIME,
  formatINR,
  formatQty,
  getQtyStep,
  getUnitLabelText,
  handleImageError,
  resolveImageUrl,
} from '../../lib/format';

export default function CartDrawer() {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    subtotal,
    deliveryFee,
    grandTotal,
    freeDeliveryGap,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={() => setDrawerOpen(false)}
      />
      <aside className="animate-slide-in relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fresh-100 text-fresh-700">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Basket</h2>
              <p className="text-xs text-slate-500">{items.length} item(s) · Delivery at {EXPECTED_DELIVERY_TIME}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-sun-200 bg-sun-50 px-5 py-2.5 text-xs font-medium text-amber-900">
            {freeDeliveryGap > 0
              ? `Add ${formatINR(freeDeliveryGap)} more for FREE doorstep delivery!`
              : '🎉 You unlocked FREE doorstep delivery!'}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-fresh-50 text-fresh-500">
                <ShoppingBasket className="h-8 w-8" />
              </div>
              <p className="mt-4 text-base font-bold text-slate-800">Your basket is empty</p>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Explore crisp apples, golden mangoes, and more handpicked fruits.
              </p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="btn-primary mt-5"
              >
                Browse Fruits
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {items.map((item) => {
                const step = getQtyStep(item.unitLabel);
                return (
                <li
                  key={item.productId}
                  className="flex gap-3.5 rounded-2xl border border-slate-100 bg-cream-50 p-3"
                >
                  <img
                    src={resolveImageUrl(item.imageUrl, item.unitLabel)}
                    alt={item.name}
                    className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover"
                    onError={(e) => handleImageError(e, item.unitLabel)}
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                        <p className="text-xs text-slate-500">
                          {formatINR(item.pricePerKg)} / {getUnitLabelText(item.unitLabel)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantityKg - step)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[56px] text-center text-xs font-bold text-slate-900">
                          {formatQty(item.quantityKg, item.unitLabel)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantityKg + step)}
                          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-fresh-700">
                        {formatINR(item.pricePerKg * item.quantityKg)}
                      </span>
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-100 bg-white p-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="font-semibold text-fresh-700">
                  {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span className="text-fresh-700">{formatINR(grandTotal)}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="btn-secondary w-full py-2.5 text-xs"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="btn-primary w-full py-2.5 text-xs"
              >
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
