import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  ShoppingBag,
  Clock,
  CheckCircle2,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import { formatDateTime, formatINR, formatQty, handleImageError, resolveImageUrl } from '../../lib/format';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { useAdminLive } from '../../components/admin/AdminLayout';

const PIE_COLORS = ['#eab308', '#0ea5e9', '#8b5cf6', '#f97316', '#10b981', '#ef4444'];

export default function AdminOverviewPage() {
  const { refreshTick, openOrderById } = useAdminLive();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest('/admin/dashboard');
      setData(res);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshTick]);

  if (loading || !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
      </div>
    );
  }

  const { stats, revenueByDay, statusBreakdown, lowStockProducts, recentOrders } = data;

  const kpis = [
    {
      label: 'Total Products',
      value: stats.totalProducts,
      sub: `${stats.outOfStockCount} out of stock`,
      icon: Package,
      color: 'bg-slate-900 text-white',
    },
    {
      label: 'Total Stock Units',
      value: Number(stats.totalStockKg || 0),
      sub: `Alert below ${stats.thresholdKg} units (kg/packs)`,
      icon: Boxes,
      color: 'bg-emerald-700 text-white',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      sub: `${stats.cancelledOrders} cancelled`,
      icon: ShoppingBag,
      color: 'bg-sky-600 text-white',
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      sub: 'Needs action',
      icon: Clock,
      color: 'bg-amber-500 text-white',
    },
    {
      label: 'Completed Orders',
      value: stats.completedOrders,
      sub: 'Delivered successfully',
      icon: CheckCircle2,
      color: 'bg-teal-600 text-white',
    },
    {
      label: 'Total Sales',
      value: formatINR(stats.totalSales),
      sub: 'Excluding cancelled',
      icon: IndianRupee,
      color: 'bg-fresh-800 text-sun-200',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500">
            Live snapshot of your FreshBasket fruit inventory and online orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/inventory"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Manage Inventory
          </Link>
          <Link
            to="/admin/orders"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            View All Orders
          </Link>
        </div>
      </div>

      {/* Low Stock Warning Banner */}
      {lowStockProducts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-amber-950">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm font-semibold">
              <strong>{lowStockProducts.length} fruit(s)</strong> need restocking (below{' '}
              {stats.thresholdKg} kg threshold or unavailable):{' '}
              <span className="font-normal">
                {lowStockProducts.map((p) => `${p.name} (${formatQty(p.stockKg, p.unitLabel)})`).join(', ')}
              </span>
            </p>
          </div>
          <Link
            to="/admin/inventory?stockStatus=low"
            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            Restock Now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">{kpi.value}</p>
                <p className="mt-0.5 text-xs text-slate-400">{kpi.sub}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${kpi.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Revenue (Last 7 Days)</h2>
              <p className="text-xs text-slate-500">Daily non-cancelled order sales in ₹</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueByDay} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#15803d" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#15803d" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(val) => [formatINR(val), 'Sales']}
                  contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#15803d"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
          <h2 className="text-base font-bold text-slate-900">Orders by Status</h2>
          <p className="text-xs text-slate-500">Current distribution across stages</p>
          {statusBreakdown.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs text-slate-400">
              No orders recorded yet.
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {statusBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                {statusBreakdown.map((item, idx) => (
                  <div key={item.status} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1">
                    <span className="flex items-center gap-1.5 truncate text-slate-600">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      {item.status}
                    </span>
                    <strong className="text-slate-900">{item.count}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Orders + Low Stock */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Recent Customer Orders</h2>
            <Link to="/admin/orders" className="text-xs font-bold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-400">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => openOrderById(order.orderCode)}
                      className="cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-3 font-bold text-emerald-800">{order.orderCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{order.customerName}</p>
                        <p className="text-xs text-slate-400">{order.customerMobile}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatINR(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Low Stock Watchlist</h2>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              ≤ {stats.thresholdKg} kg
            </span>
          </div>
          <ul className="divide-y divide-slate-100 p-2">
            {lowStockProducts.length === 0 ? (
              <li className="px-3 py-8 text-center text-xs text-emerald-700 font-medium">
                All fruits are well-stocked!
              </li>
            ) : (
              lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-slate-50">
                  <img
                    src={resolveImageUrl(p.imageUrl, p.unitLabel)}
                    alt={p.name}
                    className="h-10 w-10 rounded-lg object-cover"
                    onError={(e) => handleImageError(e, p.unitLabel)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.category}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      p.stockKg <= 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {formatQty(p.stockKg, p.unitLabel)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
