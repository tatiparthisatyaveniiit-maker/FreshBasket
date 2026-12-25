const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^[0-9+\-\s]{7,15}$/;
const PINCODE_RE = /^[0-9]{4,10}$/;

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_RE.test(value.trim());
}

function validatePasswordStrength(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[a-z]/.test(value)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter.' };
  }
  if (!/[A-Z]/.test(value)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter.' };
  }
  if (!/[0-9]/.test(value)) {
    return { valid: false, message: 'Password must contain at least one number.' };
  }
  return { valid: true, message: '' };
}

function isValidMobile(value) {
  if (typeof value !== 'string') return false;
  const digits = value.replace(/\D/g, '');
  return MOBILE_RE.test(value.trim()) && digits.length >= 10 && digits.length <= 13;
}

function isValidMobileOptional(value) {
  if (value === undefined || value === null || String(value).trim() === '') return true;
  return isValidMobile(String(value));
}

function isValidPincode(value) {
  return typeof value === 'string' && PINCODE_RE.test(value.trim());
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizePositiveNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

function sanitizeNonNegativeNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

module.exports = {
  isValidEmail,
  validatePasswordStrength,
  isValidMobile,
  isValidMobileOptional,
  isValidPincode,
  slugify,
  sanitizePositiveNumber,
  sanitizeNonNegativeNumber,
};
