import { useState } from 'react';
import { X, Phone, MapPin, Banknote, Check, AlertTriangle } from 'lucide-react';
import {
  EXPECTED_DELIVERY_TIME,
  formatDateTime,
  formatINR,
  formatQty,
  getUnitLabelText,
  ORDER_STATUS_STEPS,
} from '../../lib/format';
import { OrderStatusBadge } from '../common/StatusBadge';
import ConfirmDialog from '../common/ConfirmDialog';

export default function OrderDetailModal({ order, onClose, onStatusChange }) {
  const [updating, setUpdating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (!order) return null;

  const currentIdx = ORDER_STATUS_STEPS.indexOf(order.status);
  const nextStatus =
    currentIdx >= 0 && currentIdx < ORDER_STATUS_STEPS.length - 1
      ? ORDER_STATUS_STEPS[currentIdx + 1]
      : null;

  const handleStatusUpdate = async (status) => {
    setUpdating(true);
    try {
      await onStatusChange(order.id, status);
    } finally {
      setUpdating(false);
      setConfirmCancel(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-up flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-extrabold tracking-tight">Order {order.orderCode}</h2>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Status progression */}
          {order.status !== 'Cancelled' && (
            <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Fulfillment Pipeline
              </p>
              <div className="grid grid-cols-5 gap-2">
                {ORDER_STATUS_STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusUpdate(step)}
                      className="flex flex-col items-center text-center group"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600 group-hover:bg-emerald-100'
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" /> : idx + 1}
                      </span>
                      <span
                        className={`mt-1 text-[10px] font-semibold leading-tight ${
                          done ? 'text-emerald-800' : 'text-slate-500'
                        }`}
                      >
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {order.status === 'Cancelled' && (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Order cancelled. {order.stockRestored ? 'Inventory stock was automatically restored.' : ''}
            </div>
          )}

          {/* Customer Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Customer Details
              </p>
              <p className="mt-2 text-sm font-bold text-slate-900">{order.customerName}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                <Phone className="h-3.5 w-3.5 text-slate-400" /> {order.customerMobile}
              </p>
              <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  {order.hostelBlock && order.roomNumber
                    ? `${order.hostelBlock}, Room ${order.roomNumber}`
                    : `${order.deliveryAddress}${order.city ? `, ${order.city}` : ''}${order.pincode ? ` — ${order.pincode}` : ''}`}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Payment & Notes
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Banknote className="h-4 w-4 text-emerald-600" /> {order.paymentMethod}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                <strong>Expected Delivery:</strong> {order.expectedDeliveryTime || EXPECTED_DELIVERY_TIME}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                <strong>Delivery Instructions:</strong>{' '}
                {order.deliveryInstructions || 'None provided'}
              </p>
            </div>
          </div>

          {/* Items table */}
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-4 py-2.5 text-right">Unit Price</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(order.items || []).map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{item.productName}</td>
                    <td className="px-4 py-2.5 text-right text-slate-600">
                      {formatINR(item.pricePerKg)} / {getUnitLabelText(item.unitLabel)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600">
                      {formatQty(item.quantityKg, item.unitLabel)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-end gap-1 text-sm">
            <p className="text-slate-600">Subtotal: <strong className="text-slate-900">{formatINR(order.subtotal)}</strong></p>
            <p className="text-slate-600">Delivery: <strong className="text-emerald-700">{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</strong></p>
            <p className="text-lg font-extrabold text-slate-900">
              Total Amount: <span className="text-emerald-700">{formatINR(order.totalAmount)}</span>
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          {order.status !== 'Cancelled' && order.status !== 'Delivered' ? (
            <button
              type="button"
              disabled={updating}
              onClick={() => setConfirmCancel(true)}
              className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
            >
              Cancel Order & Restore Stock
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            {nextStatus && order.status !== 'Cancelled' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusUpdate(nextStatus)}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {updating ? 'Updating...' : `Mark as ${nextStatus}`}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title={`Cancel ${order.orderCode}?`}
        message="This will cancel the customer's order and automatically restore all fruit quantities back into your available inventory."
        confirmLabel="Yes, Cancel & Restore"
        loading={updating}
        onConfirm={() => handleStatusUpdate('Cancelled')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
