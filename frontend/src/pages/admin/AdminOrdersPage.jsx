import { useCallback, useEffect, useState } from 'react';
import { Search, Eye, Loader2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  ALL_ORDER_STATUSES,
  formatDateTime,
  formatINR,
  formatQty,
} from '../../lib/format';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { useAdminLive } from '../../components/admin/AdminLayout';
import { useToast } from '../../context/ToastContext';

export default function AdminOrdersPage() {
  const { refreshTick, openOrderById, handleOrderStatusChange } = useAdminLive();
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiRequest(`/admin/orders?${params.toString()}`);
      setOrders(data.orders || []);
    } catch (err) {
      showToast(err.message || 'Could not load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, refreshTick]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Order Management</h1>
        <p className="text-sm text-slate-500">
          Track, accept, prepare, deliver, or cancel customer orders with automatic stock restoration.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, customer name, or mobile..."
            className="admin-input pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['all', ...ALL_ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === st
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Ordered Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-xs text-slate-400">
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-3 font-extrabold text-emerald-800">
                        <button
                          type="button"
                          onClick={() => openOrderById(order.orderCode)}
                          className="hover:underline"
                        >
                          {order.orderCode}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{order.customerName}</p>
                        <p className="text-xs text-slate-500">{order.customerMobile}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-[230px]">
                        {(order.items || []).map((i) => `${i.productName} (${formatQty(i.quantityKg, i.unitLabel)})`).join(', ')}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatINR(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            value={order.status}
                            disabled={order.status === 'Cancelled'}
                            onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-none disabled:opacity-50"
                          >
                            {ALL_ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openOrderById(order.orderCode)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                            title="View full order"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
