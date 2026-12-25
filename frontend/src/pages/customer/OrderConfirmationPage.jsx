import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  MapPin,
  Banknote,
  ArrowRight,
  Loader2,
  Clock,
  XCircle,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { getGuestCancelToken } from '../../lib/guestOrders';
import {
  CANCELLABLE_STATUSES,
  EXPECTED_DELIVERY_TIME,
  formatDateTime,
  formatINR,
  formatQty,
} from '../../lib/format';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function OrderConfirmationPage() {
  const { orderCode } = useParams();
  const location = useLocation();
  const { showToast } = useToast();

  const initialToken = location.state?.cancelToken || getGuestCancelToken(orderCode);
  const [cancelToken] = useState(initialToken);
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (order) return;
    if (!cancelToken) {
      setLoading(false);
      return;
    }
    apiRequest(`/orders/${orderCode}`, {
      headers: { 'x-cancel-token': cancelToken },
    })
      .then((data) => setOrder(data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [order, orderCode, cancelToken]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-fresh-600" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900">Order not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          Open this page from the browser where you placed the order, or look it up on My Orders.
        </p>
        <Link to="/my-orders" className="btn-primary mt-6">
          View My Orders
        </Link>
      </div>
    );
  }

  const canCancel = Boolean(cancelToken) && CANCELLABLE_STATUSES.includes(order.status);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const data = await apiRequest(`/orders/${order.orderCode}/cancel`, {
        method: 'PATCH',
        headers: { 'x-cancel-token': cancelToken },
        body: { cancelToken },
      });
      setOrder(data.order);
      showToast(data.message || `Order ${order.orderCode} cancelled.`);
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error');
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-fresh-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-fresh-600 to-fresh-800 px-6 py-9 text-center text-white sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sun-300 text-fresh-950">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-sun-200">
            {order.status === 'Cancelled' ? 'Order Cancelled' : 'Order Confirmed'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
            Thank you, {order.customerName}!
          </h1>
          <p className="mt-2 text-sm text-fresh-100">
            {order.status === 'Cancelled'
              ? 'Your order has been cancelled and reserved stock has been restored.'
              : 'Your order has been placed and saved. Our shop owner has been notified instantly.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-bold">
              <Package className="h-4 w-4 text-sun-300" />
              Order ID: {order.orderCode}
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sun-300 px-4 py-1.5 text-sm font-bold text-fresh-950">
              <Clock className="h-4 w-4" />
              Expected Delivery: {order.expectedDeliveryTime || EXPECTED_DELIVERY_TIME}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid gap-4 rounded-2xl bg-cream-100 p-5 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-fresh-600" /> Delivery To
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">{order.customerName}</p>
              <p className="text-xs text-slate-600">{order.customerMobile}</p>
              <p className="mt-1 text-xs font-medium text-slate-700">
                {order.hostelBlock && order.roomNumber
                  ? `${order.hostelBlock}, Room ${order.roomNumber}`
                  : `${order.deliveryAddress}${order.city ? `, ${order.city}` : ''}`}
              </p>
              {order.deliveryInstructions && (
                <p className="mt-1 text-xs italic text-slate-500">
                  Note: {order.deliveryInstructions}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 sm:justify-end">
                <Banknote className="h-3.5 w-3.5 text-fresh-600" /> Order Details
              </p>
              <div className="mt-2 flex sm:justify-end">
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Expected Delivery:{' '}
                <strong>{order.expectedDeliveryTime || EXPECTED_DELIVERY_TIME}</strong>
              </p>
              <p className="text-xs text-slate-600">Payment: {order.paymentMethod}</p>
              <p className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</p>
            </div>
          </div>

          <h2 className="mt-6 text-sm font-bold uppercase tracking-wider text-slate-500">
            Ordered Items
          </h2>
          <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {(order.items || []).map((item) => (
              <div key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-slate-900">{item.productName}</p>
                  <p className="text-xs text-slate-500">
                    {formatQty(item.quantityKg, item.unitLabel)} × {formatINR(item.pricePerKg)}
                  </p>
                </div>
                <span className="font-bold text-slate-900">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-semibold text-fresh-700">
                {order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2.5 text-lg font-extrabold text-slate-900">
              <span>Total Payable (COD)</span>
              <span className="text-fresh-700">{formatINR(order.totalAmount)}</span>
            </div>
          </div>

          {canCancel && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-fresh-100 bg-fresh-50/70 px-4 py-2.5 text-xs text-fresh-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-fresh-700" />
              Your secure order cancellation token is saved in this browser so only you can cancel this order.
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/my-orders" className="btn-primary">
              Track My Orders <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/shop" className="btn-secondary">
              Continue Shopping
            </Link>
            {canCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" /> Cancel Order
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title={`Cancel ${order.orderCode}?`}
        message="Are you sure you want to cancel this order? Items will be returned to shop stock."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
