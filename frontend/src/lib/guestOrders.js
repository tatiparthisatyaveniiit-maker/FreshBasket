const GUEST_ORDERS_KEY = 'freshbasket_guest_orders_v1';

export function readGuestOrderRefs() {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestOrderRef({ orderCode, cancelToken, customerName = '', createdAt = '' }) {
  if (!orderCode || !cancelToken) return;
  try {
    const normalized = String(orderCode).toUpperCase();
    const existing = readGuestOrderRefs().filter(
      (entry) => String(entry.orderCode).toUpperCase() !== normalized
    );
    const next = [
      {
        orderCode: normalized,
        cancelToken,
        customerName,
        createdAt: createdAt || new Date().toISOString(),
      },
      ...existing,
    ].slice(0, 30);
    localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function getGuestCancelToken(orderCode) {
  if (!orderCode) return '';
  const normalized = String(orderCode).toUpperCase();
  const match = readGuestOrderRefs().find(
    (entry) => String(entry.orderCode).toUpperCase() === normalized
  );
  return match?.cancelToken || '';
}
