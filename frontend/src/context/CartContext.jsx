import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../lib/format';

const CART_STORAGE_KEY = 'freshbasket_cart_v1';
const CartContext = createContext(null);

function readGuestCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeItem(product, quantityKg) {
  return {
    productId: product.id ?? product.productId,
    name: product.name,
    slug: product.slug,
    category: product.category,
    imageUrl: product.imageUrl,
    pricePerKg: Number(product.pricePerKg),
    stockKg: Number(product.stockKg),
    unitLabel: product.unitLabel || 'kg',
    isAvailable: product.isAvailable !== false && Number(product.stockKg) > 0,
    quantityKg: Math.round(Number(quantityKg) * 100) / 100,
  };
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readGuestCart());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const addItem = useCallback((product, quantityKg = 1) => {
    const targetId = product.id ?? product.productId;
    const minQty = product.unitLabel === 'pack' ? 1 : 0.5;
    const qtyToAdd = Math.max(minQty, Number(quantityKg) || 1);
    const maxStock = Number(product.stockKg || 0);
    if (maxStock <= 0 || product.isAvailable === false) {
      return { ok: false, message: 'Out of stock' };
    }

    let result = { ok: true, quantityKg: qtyToAdd };
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === targetId);
      let next;
      if (idx >= 0) {
        const newQty = Math.min(maxStock, Math.round((prev[idx].quantityKg + qtyToAdd) * 100) / 100);
        result = {
          ok: newQty > prev[idx].quantityKg,
          capped: prev[idx].quantityKg + qtyToAdd > maxStock,
          quantityKg: newQty,
        };
        next = [...prev];
        next[idx] = normalizeItem(product, newQty);
      } else {
        const clamped = Math.min(maxStock, qtyToAdd);
        result = { ok: true, capped: qtyToAdd > maxStock, quantityKg: clamped };
        next = [...prev, normalizeItem(product, clamped)];
      }
      writeGuestCart(next);
      return next;
    });
    return result;
  }, []);

  const updateQuantity = useCallback((productId, quantityKg) => {
    const qty = Math.round(Number(quantityKg) * 100) / 100;
    setItems((prev) => {
      let next;
      if (qty <= 0) {
        next = prev.filter((i) => i.productId !== productId);
      } else {
        next = prev.map((i) => {
          if (i.productId !== productId) return i;
          const maxStock = i.stockKg > 0 ? i.stockKg : qty;
          return { ...i, quantityKg: Math.min(maxStock, qty) };
        });
      }
      writeGuestCart(next);
      return next;
    });
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.productId !== productId);
      writeGuestCart(next);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    writeGuestCart([]);
  }, []);

  const totals = useMemo(() => {
    const itemCount = items.length;
    const totalWeightKg =
      Math.round(items.reduce((sum, i) => sum + Number(i.quantityKg), 0) * 100) / 100;
    const subtotal =
      Math.round(
        items.reduce((sum, i) => sum + Number(i.pricePerKg) * Number(i.quantityKg), 0) * 100
      ) / 100;
    const deliveryFee =
      subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
    const grandTotal = Math.round((subtotal + deliveryFee) * 100) / 100;
    const freeDeliveryGap = Math.max(
      0,
      Math.round((FREE_DELIVERY_THRESHOLD - subtotal) * 100) / 100
    );
    return { itemCount, totalWeightKg, subtotal, deliveryFee, grandTotal, freeDeliveryGap };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...totals,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
