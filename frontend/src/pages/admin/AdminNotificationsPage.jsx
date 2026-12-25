import { useCallback, useEffect, useState } from 'react';
import { Bell, AlertTriangle, CheckCheck, XCircle, Loader2, ArrowRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatDateTime, formatINR, formatQty } from '../../lib/format';
import { useAdminLive } from '../../components/admin/AdminLayout';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'new_order', label: 'New Orders' },
  { key: 'low_stock', label: 'Low Stock' },
  { key: 'order_cancelled', label: 'Cancelled' },
];

export default function AdminNotificationsPage() {
  const { refreshTick, markRead, markAllRead, unreadCount } = useAdminLive();
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest(`/admin/notifications?filter=${filter}&limit=100`);
      setItems(data.notifications || []);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load, refreshTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Notification History
          </h1>
          <p className="text-sm text-slate-500">
            Real-time log of new customer orders, low-stock warnings, and cancellations.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={async () => {
              await markAllRead();
              load();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              filter === f.key
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            No notifications found in this category.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => {
              const Icon =
                n.type === 'new_order'
                  ? Bell
                  : n.type === 'low_stock'
                  ? AlertTriangle
                  : XCircle;
              const badgeColor =
                n.type === 'new_order'
                  ? 'bg-emerald-100 text-emerald-700'
                  : n.type === 'low_stock'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-rose-100 text-rose-700';
              const payload = n.payload || {};

              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={async () => {
                      await markRead(n);
                      load();
                    }}
                    className={`flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-slate-50 ${
                      n.is_read ? '' : 'bg-emerald-50/40'
                    }`}
                  >
                    <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badgeColor}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {!n.is_read && (
                            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-600" />
                          )}
                          {n.title}
                        </p>
                        <span className="text-xs text-slate-400">{formatDateTime(n.created_at)}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.message}</p>

                      {n.type === 'new_order' && Array.isArray(payload.items) && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {payload.items.map((item, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {item.productName} – {formatQty(item.quantityKg, item.unitLabel)} – {formatINR(item.lineTotal)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-700">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
