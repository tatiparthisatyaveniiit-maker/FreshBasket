import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ChevronDown,
  ChevronUp,
  Loader2,
  ArrowRight,
  Check,
  Clock,
  XCircle,
  Search,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { getGuestCancelToken, readGuestOrderRefs } from '../../lib/guestOrders';
import {
  CANCELLABLE_STATUSES,
  EXPECTED_DELIVERY_TIME,
  formatDateTime,
  formatINR,
  formatQty,
  ORDER_STATUS_STEPS,
} from '../../lib/format';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Order lookup by Order ID + Phone (read-only status check from any device)
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const { showToast } = useToast();

  const fetchBrowserOrders = useCallback(async () => {
    const refs = readGuestOrderRefs();
    if (refs.length === 0) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const results = await Promise.allSettled(
        refs.map((ref) =>
          apiRequest(`/orders/${encodeURIComponent(ref.orderCode)}`, {
            headers: { 'x-cancel-token': ref.cancelToken },
          }).then((data) => ({
            ...data.order,
            cancelToken: ref.cancelToken,
          }))
        )
      );

      const loaded = results
        .filter((r) => r.status === 'fulfilled' && r.value)
        .map((r) => r.value)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setOrders(loaded);
      if (loaded.length > 0 && expandedId === null) {
        setExpandedId(loaded[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [expandedId]);

  useEffect(() => {
    fetchBrowserOrders();
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookingUp(true);
    setLookupError('');
    try {
      const data = await apiRequest('/orders/lookup', {
        method: 'POST',
        body: {
          orderCode: lookupCode.trim().toUpperCase(),
          customerMobile: lookupPhone.trim(),
        },
      });
      const existingToken = getGuestCancelToken(data.order.orderCode);
      const found = { ...data.order, cancelToken: existingToken || '' };
      setOrders((prev) => {
        const rest = prev.filter((o) => o.orderCode !== found.orderCode);
        return [found, ...rest];
      });
      setExpandedId(found.id);
      setLookupCode('');
      setLookupPhone('');
      showToast(`Found order ${found.orderCode}`);
    } catch (err) {
      setLookupError(err.message || 'No matching order found.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    const token = cancelTarget.cancelToken || getGuestCancelToken(cancelTarget.orderCode);
    if (!token) {
      showToast('Cancellation token missing on this device.', 'error');
      setCancelTarget(null);
      return;
    }

    setCancelling(true);
    try {
      const data = await apiRequest(`/orders/${cancelTarget.orderCode}/cancel`, {
        method: 'PATCH',
        headers: { 'x-cancel-token': token },
        body: { cancelToken: token },
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === cancelTarget.id ? { ...data.order, cancelToken: token } : o))
      );
      showToast(data.message || `Order ${cancelTarget.orderCode} cancelled.`);
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error');
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
            Guest Order Tracking
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-fresh-950 sm:text-4xl">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Orders placed from this browser appear below automatically — no login required.
          </p>
        </div>
        {orders.length > 0 && (
          <button
            type="button"
            onClick={fetchBrowserOrders}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
          </button>
        )}
      </div>

      {/* Look up Order Form */}
      <form
        onSubmit={handleLookup}
        className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-5">
          <label className="mb-1 block text-xs font-bold text-slate-700">Order ID</label>
          <input
            type="text"
            required
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="e.g. ORD1005"
            className="input-field py-2"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="mb-1 block text-xs font-bold text-slate-700">Phone Number</label>
          <input
            type="tel"
            required
            value={lookupPhone}
            onChange={(e) => setLookupPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="input-field py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={lookingUp}
            className="btn-primary w-full py-2.5 text-xs"
          >
            {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Track
          </button>
        </div>
        {lookupError && (
          <p className="sm:col-span-12 text-xs font-semibold text-rose-600">{lookupError}</p>
        )}
      </form>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-fresh-600" />
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-fresh-100 bg-white p-14 text-center shadow-card">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-fresh-50 text-fresh-600">
            <Package className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-900">
            No orders saved on this browser yet
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Place a fresh fruit or snack order directly, or look up an existing order above.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Shop Now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const expanded = expandedId === order.id;
            const currentStepIdx = ORDER_STATUS_STEPS.indexOf(order.status);
            const hasToken = Boolean(order.cancelToken || getGuestCancelToken(order.orderCode));
            const canCancel = hasToken && CANCELLABLE_STATUSES.includes(order.status);

            return (
              <div
                key={order.orderCode}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : order.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition hover:bg-cream-50/70 sm:px-6"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fresh-50 text-fresh-700">
                      <Package className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-slate-900">
                          {order.orderCode}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(order.createdAt)} · {order.items.length} item(s) ·{' '}
                        {order.paymentMethod} · Delivery:{' '}
                        {order.expectedDeliveryTime || EXPECTED_DELIVERY_TIME}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-extrabold text-fresh-700">
                      {formatINR(order.totalAmount)}
                    </span>
                    {expanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-cream-50/60 p-5 sm:px-6">
                    {order.status !== 'Cancelled' ? (
                      <div className="mb-6">
                        <div className="grid grid-cols-5 gap-2">
                          {ORDER_STATUS_STEPS.map((step, idx) => {
                            const done = idx <= currentStepIdx;
                            return (
                              <div key={step} className="flex flex-col items-center text-center">
                                <div
                                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                                    done
                                      ? 'bg-fresh-600 text-white shadow-soft'
                                      : 'bg-slate-200 text-slate-500'
                                  }`}
                                >
                                  {done ? <Check className="h-4 w-4" /> : idx + 1}
                                </div>
                                <span
                                  className={`mt-1.5 text-[10px] font-semibold leading-tight sm:text-xs ${
                                    done ? 'text-fresh-800' : 'text-slate-400'
                                  }`}
                                >
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                        This order was cancelled. Reserved stock has been restored.
                      </div>
                    )}

                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="rounded-2xl border border-slate-100 bg-white p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Ordered Items
                        </p>
                        <ul className="mt-2.5 divide-y divide-slate-100 text-sm">
                          {order.items.map((item) => (
                            <li key={item.id} className="flex justify-between py-2">
                              <span className="text-slate-700">
                                <strong className="text-slate-900">{item.productName}</strong> ×{' '}
                                {formatQty(item.quantityKg, item.unitLabel)}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {formatINR(item.lineTotal)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-fresh-700">
                          <span>Total</span>
                          <span>{formatINR(order.totalAmount)}</span>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-100 bg-white p-4 text-sm">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Delivery Details
                        </p>
                        <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-fresh-50 px-2.5 py-1 text-xs font-semibold text-fresh-800">
                          <Clock className="h-3.5 w-3.5" />
                          Expected Delivery: {order.expectedDeliveryTime || EXPECTED_DELIVERY_TIME}
                        </p>
                        <p className="mt-2 font-bold text-slate-900">{order.customerName}</p>
                        <p className="text-xs text-slate-600">{order.customerMobile}</p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {order.hostelBlock && order.roomNumber
                            ? `${order.hostelBlock}, Room ${order.roomNumber}`
                            : `${order.deliveryAddress}${order.city ? `, ${order.city}` : ''}`}
                        </p>
                        {order.deliveryInstructions && (
                          <p className="mt-2 rounded-xl bg-sun-50 px-3 py-2 text-xs text-amber-900">
                            Note: {order.deliveryInstructions}
                          </p>
                        )}
                      </div>
                    </div>

                    {canCancel ? (
                      <div className="mt-4 flex justify-end border-t border-slate-200/70 pt-4">
                        <button
                          type="button"
                          onClick={() => setCancelTarget(order)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                        >
                          <XCircle className="h-4 w-4" />
                          Cancel Order
                        </button>
                      </div>
                    ) : CANCELLABLE_STATUSES.includes(order.status) && !hasToken ? (
                      <p className="mt-4 border-t border-slate-200/70 pt-3 text-right text-xs text-slate-500">
                        To cancel this order, use the browser where you originally placed it or contact the shop owner.
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel ${cancelTarget?.orderCode}?`}
        message="This will cancel your order and return the items to shop stock. This cannot be undone."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
