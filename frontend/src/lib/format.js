export function formatINR(amount) {
  const value = Number(amount || 0);
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatKg(value) {
  const num = Number(value || 0);
  return `${Number.isInteger(num) ? num : Number(num.toFixed(2))} kg`;
}

export function formatQty(value, unitLabel = 'kg') {
  const num = Number(value || 0);
  const formatted = Number.isInteger(num) ? num : Number(num.toFixed(2));
  if (unitLabel === 'pack') {
    return `${formatted} ${formatted === 1 ? 'pack' : 'packs'}`;
  }
  return `${formatted} kg`;
}

export function getQtyStep(unitLabel = 'kg') {
  return unitLabel === 'pack' ? 1 : 0.5;
}

export function getUnitLabelText(unitLabel = 'kg') {
  return unitLabel === 'pack' ? 'pack' : 'kg';
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  const checks = {
    minLength: value.length >= 8,
    lower: /[a-z]/.test(value),
    upper: /[A-Z]/.test(value),
    number: /[0-9]/.test(value),
  };
  const valid = checks.minLength && checks.lower && checks.upper && checks.number;
  let message = '';
  if (!checks.minLength) message = 'Password must be at least 8 characters long.';
  else if (!checks.lower) message = 'Password must include a lowercase letter.';
  else if (!checks.upper) message = 'Password must include an uppercase letter.';
  else if (!checks.number) message = 'Password must include a number.';
  return { valid, checks, message };
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export const ORDER_STATUS_STEPS = [
  'Pending',
  'Accepted',
  'Preparing',
  'Out for Delivery',
  'Delivered',
];

export const CANCELLABLE_STATUSES = ['Pending', 'Accepted', 'Preparing'];

export const ALL_ORDER_STATUSES = [...ORDER_STATUS_STEPS, 'Cancelled'];

export const ORDER_STATUS_META = {
  Pending: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  Accepted: {
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
    dot: 'bg-sky-500',
  },
  Preparing: {
    bg: 'bg-violet-50',
    text: 'text-violet-800',
    border: 'border-violet-200',
    dot: 'bg-violet-500',
  },
  'Out for Delivery': {
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  Delivered: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  Cancelled: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
};

export function getFallbackImage(unitLabel = 'kg') {
  return unitLabel === 'pack' ? '/images/fallback-snack.svg' : '/images/fallback-fruit.svg';
}

export function resolveImageUrl(url, unitLabel = 'kg') {
  const cleaned = String(url || '').trim().replace(/\\/g, '/');
  if (!cleaned) return getFallbackImage(unitLabel);
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://') || cleaned.startsWith('data:')) {
    return cleaned;
  }
  if (cleaned.startsWith('/public/')) {
    return cleaned.slice('/public'.length);
  }
  if (cleaned.startsWith('public/')) {
    return `/${cleaned.slice('public/'.length)}`;
  }
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function handleImageError(e, unitLabel = 'kg') {
  const img = e.currentTarget;
  img.onerror = null;
  img.src = getFallbackImage(unitLabel);
}

export const FREE_DELIVERY_THRESHOLD = 399;
export const STANDARD_DELIVERY_FEE = 30;
export const EXPECTED_DELIVERY_TIME = '5:00 PM';
