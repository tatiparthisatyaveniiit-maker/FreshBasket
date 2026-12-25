import { X, Bell, AlertTriangle, ArrowRight, Package } from 'lucide-react';
import { formatINR, formatQty } from '../../lib/format';

export default function NotificationPopup({ notification, onClose, onViewOrder }) {
  if (!notification) return null;

  const isNewOrder = notification.type === 'new_order';
  const payload = notification.payload || {};

  return (
    <div className="animate-slide-in fixed right-5 top-20 z-[110] w-[360px] max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div
        className={`flex items-center justify-between px-4 py-3 text-white ${
          isNewOrder
            ? 'bg-emerald-700'
            : notification.type === 'low_stock'
            ? 'bg-amber-600'
            : 'bg-rose-600'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
          {isNewOrder ? <Bell className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {isNewOrder ? 'NEW ORDER RECEIVED!' : notification.type === 'low_stock' ? 'LOW STOCK ALERT' : 'ORDER CANCELLED'}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 text-sm">
        {isNewOrder ? (
          <>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                <Package className="h-4 w-4 text-emerald-700" />
                Order ID: {payload.orderCode || '—'}
              </span>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                {payload.status || 'Pending'}
              </span>
            </div>

            <div className="mt-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p><strong>Customer:</strong> {payload.customerName}</p>
              <p className="mt-0.5"><strong>Mobile:</strong> {payload.customerMobile}</p>
            </div>

            {Array.isArray(payload.items) && payload.items.length > 0 && (
              <div className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                {payload.items.slice(0, 4).map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {item.productName} – {formatQty(item.quantityKg, item.unitLabel)}
                    </span>
                    <span className="font-semibold text-slate-900">{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
                {payload.items.length > 4 && (
                  <p className="text-slate-400">+{payload.items.length - 4} more item(s)</p>
                )}
              </div>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-base font-extrabold text-emerald-700">
                Total: {formatINR(payload.totalAmount)}
              </span>
              <button
                type="button"
                onClick={() => onViewOrder(payload.orderCode || payload.orderId)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800"
              >
                View Order <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="font-bold text-slate-900">{notification.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{notification.message}</p>
            <div className="mt-3 flex justify-end">
              {notification.order_id || payload.orderCode ? (
                <button
                  type="button"
                  onClick={() => onViewOrder(payload.orderCode || notification.order_id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Open Order <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Dismiss
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
