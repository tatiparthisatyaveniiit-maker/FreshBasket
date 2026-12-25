import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, ShieldCheck, Loader2, CheckCircle2, MapPin, ArrowLeft, Clock } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { saveGuestOrderRef } from '../../lib/guestOrders';
import {
  EXPECTED_DELIVERY_TIME,
  formatINR,
  formatQty,
  handleImageError,
  resolveImageUrl,
} from '../../lib/format';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `fb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutPage() {
  const { items, subtotal, deliveryFee, grandTotal, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerName: '',
    customerMobile: '',
    hostelBlock: '',
    roomNumber: '',
    deliveryInstructions: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Stable key prevents duplicate orders even on rapid double-clicks
  const idempotencyKeyRef = useRef(makeIdempotencyKey());
  const inFlightRef = useRef(false);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Add fruits or snacks to your basket before checking out.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse Shop
        </Link>
      </div>
    );
  }

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlightRef.current || submitting) return;

    inFlightRef.current = true;
    setSubmitting(true);
    setError('');

    try {
      const data = await apiRequest('/orders', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKeyRef.current,
        },
        body: {
          customerName: form.customerName.trim(),
          customerMobile: form.customerMobile.trim(),
          hostelBlock: form.hostelBlock.trim(),
          roomNumber: form.roomNumber.trim(),
          deliveryInstructions: form.deliveryInstructions.trim(),
          paymentMethod: 'COD',
          idempotencyKey: idempotencyKeyRef.current,
          items: items.map((i) => ({
            productId: i.productId,
            quantityKg: i.quantityKg,
          })),
        },
      });

      const cancelToken = data.cancelToken || data.order?.cancelToken || '';
      if (cancelToken) {
        saveGuestOrderRef({
          orderCode: data.order.orderCode,
          cancelToken,
          customerName: data.order.customerName,
          createdAt: data.order.createdAt,
        });
      }

      clearCart();
      showToast(`Order ${data.order.orderCode} placed successfully!`);
      navigate(`/order-confirmation/${data.order.orderCode}`, {
        state: { order: data.order, cancelToken },
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Could not place order. Please review your details.');
      showToast(err.message || 'Order failed', 'error');
      if (err.status && err.status < 500) {
        idempotencyKeyRef.current = makeIdempotencyKey();
      }
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-fresh-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Cart
      </Link>

      <h1 className="mt-4 font-display text-3xl font-bold text-fresh-950 sm:text-4xl">
        Guest Checkout
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        No account needed. Enter your hostel delivery details and pay Cash on Delivery.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Delivery Details */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-3xl border border-fresh-100 bg-white p-6 shadow-card sm:p-8">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fresh-100 text-fresh-700">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Student Delivery Details
              </h2>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.customerName}
                  onChange={update('customerName')}
                  placeholder="Enter your full name"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.customerMobile}
                  onChange={update('customerMobile')}
                  placeholder="10-digit mobile number"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Hostel / Block *
                </label>
                <input
                  type="text"
                  required
                  value={form.hostelBlock}
                  onChange={update('hostelBlock')}
                  placeholder="e.g. Boys Hostel Block A"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Room Number *
                </label>
                <input
                  type="text"
                  required
                  value={form.roomNumber}
                  onChange={update('roomNumber')}
                  placeholder="e.g. 204"
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={form.deliveryInstructions}
                  onChange={update('deliveryInstructions')}
                  placeholder="e.g. Call when you reach the ground floor"
                  className="input-field"
                />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-fresh-100 bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900">Payment Method</h2>
            <div className="mt-4 flex items-center justify-between rounded-2xl border-2 border-fresh-500 bg-fresh-50/70 p-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-fresh-600 text-white">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-fresh-950">Cash on Delivery (COD)</p>
                  <p className="text-xs text-fresh-800/80">
                    Pay in cash or UPI when your order arrives at your hostel.
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-fresh-600" />
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900">Your Order</h2>

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-fresh-200 bg-fresh-50 px-4 py-3 text-fresh-900">
              <Clock className="h-5 w-5 shrink-0 text-fresh-700" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-fresh-700">
                  Expected Delivery Time
                </p>
                <p className="text-base font-extrabold text-fresh-950">{EXPECTED_DELIVERY_TIME}</p>
              </div>
            </div>

            <ul className="mt-5 max-h-80 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(item.imageUrl, item.unitLabel)}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    onError={(e) => handleImageError(e, item.unitLabel)}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatQty(item.quantityKg, item.unitLabel)} × {formatINR(item.pricePerKg)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {formatINR(item.pricePerKg * item.quantityKg)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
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
              <div className="flex justify-between border-t border-slate-100 pt-3 text-xl font-extrabold text-slate-900">
                <span>Total Amount</span>
                <span className="text-fresh-700">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary mt-6 w-full py-4 text-base"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Placing Order...
                </>
              ) : (
                `Place Order · ${formatINR(grandTotal)}`
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-fresh-600" />
              Secure order link generated for cancellation · No signup needed
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
