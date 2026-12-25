import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  ShoppingBag,
  Bell,
  LogOut,
  Volume2,
  VolumeX,
  Store,
  Menu,
  X,
  Leaf,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { createSocket } from '../../lib/socket';
import { playOrderAlertSound } from '../../lib/sound';
import { formatRelativeTime } from '../../lib/format';
import NotificationPopup from './NotificationPopup';
import OrderDetailModal from './OrderDetailModal';

const AdminLiveContext = createContext(null);
export function useAdminLive() {
  return useContext(AdminLiveContext);
}

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem('fb_admin_sound') !== 'off'
  );
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [popup, setPopup] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/notifications?limit=25');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Real-time Socket.IO connection for instant owner notifications
  useEffect(() => {
    const socket = createSocket();
    if (!socket) return;

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notif.id)) return prev;
        return [notif, ...prev].slice(0, 50);
      });
      setUnreadCount((c) => c + 1);
      setPopup(notif);
      setRefreshTick((t) => t + 1);

      if (soundRef.current) {
        playOrderAlertSound();
      }
    });

    socket.on('order:updated', (updatedOrder) => {
      setActiveOrder((curr) => (curr && curr.id === updatedOrder.id ? updatedOrder : curr));
      setRefreshTick((t) => t + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('fb_admin_sound', next ? 'on' : 'off');
      if (next) playOrderAlertSound();
      return next;
    });
  };

  const openOrderById = async (idOrCode) => {
    if (!idOrCode) return;
    try {
      const data = await apiRequest(`/admin/orders/${idOrCode}`);
      setActiveOrder(data.order);
      setPopup(null);
      setBellOpen(false);
    } catch (err) {
      showToast(err.message || 'Could not load order details', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId, status) => {
    try {
      const data = await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setActiveOrder(data.order);
      setRefreshTick((t) => t + 1);
      loadNotifications();
      showToast(data.message);
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  const markRead = async (notif) => {
    if (!notif.is_read) {
      try {
        const data = await apiRequest(`/admin/notifications/${notif.id}/read`, { method: 'PATCH' });
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
        setUnreadCount(data.unreadCount);
      } catch {
        // ignore
      }
    }
    const orderTarget = notif.payload?.orderCode || notif.order_id;
    if (orderTarget) {
      openOrderById(orderTarget);
    } else if (notif.type === 'low_stock') {
      setBellOpen(false);
      navigate('/admin/inventory?stockStatus=low');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/admin/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      showToast('All notifications marked read');
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#062315] text-emerald-50">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link to="/admin" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sun-300 text-fresh-950">
            <Leaf className="h-5 w-5 fill-current" />
          </span>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-white">FreshBasket</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sun-300">
              Owner Console
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-emerald-200 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-emerald-600/30 text-sun-200 ring-1 ring-emerald-500/40'
                    : 'text-emerald-100/75 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
              {item.to === '/admin/notifications' && unreadCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-[11px]">
          <span
            className={`h-2 w-2 rounded-full ${
              socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-emerald-100/80">
            {socketConnected ? 'Live order alerts active' : 'Reconnecting live feed...'}
          </span>
        </div>

        <Link
          to="/home"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-100/80 transition hover:bg-white/10 hover:text-white"
        >
          <Store className="h-4 w-4" /> View Customer Store
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/15"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <AdminLiveContext.Provider
      value={{
        notifications,
        unreadCount,
        refreshTick,
        openOrderById,
        handleOrderStatusChange,
        loadNotifications,
        markRead,
        markAllRead,
      }}
    >
      <div className="flex min-h-screen bg-slate-100 text-slate-900">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Mobile Sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-[95] flex lg:hidden">
            <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-10 w-64">{sidebarContent}</aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-sm font-bold text-slate-900">Shop Management Console</p>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Welcome back, {user?.name || 'Owner'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Sound toggle */}
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Mute order alert sound' : 'Enable order alert sound'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  soundEnabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
              </button>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((v) => !v)}
                  className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
                    <div className="animate-fade-up absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <span className="text-sm font-bold text-slate-900">
                          Notifications ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllRead}
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <li className="px-4 py-8 text-center text-xs text-slate-500">
                            No notifications yet.
                          </li>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <li key={n.id}>
                              <button
                                type="button"
                                onClick={() => markRead(n)}
                                className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-slate-50 ${
                                  n.is_read ? '' : 'bg-emerald-50/50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate text-xs font-bold text-slate-900">
                                    {!n.is_read && (
                                      <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                                    )}
                                    {n.title}
                                  </span>
                                  <span className="shrink-0 text-[10px] text-slate-400">
                                    {formatRelativeTime(n.created_at)}
                                  </span>
                                </div>
                                <p className="line-clamp-2 text-xs text-slate-600">{n.message}</p>
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                      <div className="border-t border-slate-100 p-2.5 text-center">
                        <Link
                          to="/admin/notifications"
                          onClick={() => setBellOpen(false)}
                          className="text-xs font-bold text-emerald-700 hover:underline"
                        >
                          View full notification history
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>

        {/* Real-time popup toast card */}
        <NotificationPopup
          notification={popup}
          onClose={() => setPopup(null)}
          onViewOrder={openOrderById}
        />

        {/* Shared Order Detail Modal */}
        <OrderDetailModal
          order={activeOrder}
          onClose={() => setActiveOrder(null)}
          onStatusChange={handleOrderStatusChange}
        />
      </div>
    </AdminLiveContext.Provider>
  );
}
