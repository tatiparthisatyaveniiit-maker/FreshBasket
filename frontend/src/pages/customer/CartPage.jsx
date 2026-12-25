import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBasket, ArrowRight, ArrowLeft, Clock } from 'lucide-react';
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

export default function CartPage() {
  const {
    items,
    itemCount,
    totalWeightKg,
    subtotal,
    deliveryFee,
    grandTotal,
    freeDeliveryGap,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-fresh-100 text-fresh-700">
          <ShoppingBasket className="h-10 w-10" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold text-fresh-950">
          Your shopping cart is empty
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Add fresh seasonal fruits to your basket and we will deliver them straight to your doorstep.
        </p>
        <Link to="/shop" className="btn-primary mt-7">
          Browse Fruits <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fresh-950 sm:text-4xl">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {itemCount} item(s) · Expected delivery at <strong>{EXPECTED_DELIVERY_TIME}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline"
        >
          Clear Cart
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => {
            const step = getQtyStep(item.unitLabel);
            return (
            <div
              key={item.productId}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <Link to={`/product/${item.slug}`} className="shrink-0">
                <img
                  src={resolveImageUrl(item.imageUrl, item.unitLabel)}
                  alt={item.name}
                  className="h-24 w-24 rounded-xl object-cover"
                  onError={(e) => handleImageError(e, item.unitLabel)}
                />
              </Link>

              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-display text-lg font-bold text-slate-900 hover:text-fresh-700"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">{item.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full border border-slate-200 bg-cream-50 p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantityKg - step)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[64px] text-center text-xs font-bold text-slate-900">
                        {formatQty(item.quantityKg, item.unitLabel)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantityKg + step)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatINR(item.pricePerKg)} / {getUnitLabelText(item.unitLabel)}
                    </span>
                  </div>

                  <p className="text-lg font-extrabold text-fresh-700">
                    {formatINR(item.pricePerKg * item.quantityKg)}
                  </p>
                </div>
              </div>
            </div>
            );
          })}

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-fresh-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Continue Shopping
          </Link>
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-3xl border border-fresh-100 bg-white p-6 shadow-card">
            <h2 className="font-display text-xl font-bold text-fresh-950">Order Summary</h2>

            <div className="mt-4 rounded-2xl bg-sun-50 px-4 py-3 text-xs font-semibold text-amber-900 border border-sun-200">
              {freeDeliveryGap > 0
                ? `Add ${formatINR(freeDeliveryGap)} more to unlock FREE delivery!`
                : '🎉 Awesome! Your order qualifies for FREE delivery.'}
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-fresh-50 px-3 py-2 text-xs font-semibold text-fresh-900">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-fresh-700" />
                  Expected Delivery
                </span>
                <span>{EXPECTED_DELIVERY_TIME}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Items</span>
                <span className="font-semibold text-slate-900">{itemCount}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span className="font-semibold text-fresh-700">
                  {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span className="text-fresh-700">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary mt-6 w-full py-3.5 text-sm">
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-3 text-center text-xs text-slate-500">
              Cash on Delivery (COD) available · Secure checkout
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
