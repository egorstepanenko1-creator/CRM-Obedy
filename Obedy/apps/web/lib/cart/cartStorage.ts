/**
 * Cart persistence — single source for client_cart.
 * Supports legacy format migration.
 */

import { CART_KEY } from "./storageKeys";

export function loadCart(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return migrateOldCart(parsed);
  } catch {
    return {};
  }
}

/** Legacy: { dish, quantity } or mixed. Normalize to dishId -> number. */
export function migrateOldCart(parsed: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(parsed)) {
    if (v != null && typeof v === "object" && "quantity" in v && typeof (v as { quantity: number }).quantity === "number") {
      out[id] = (v as { quantity: number }).quantity;
    } else if (typeof v === "number" && v > 0) {
      out[id] = v;
    }
  }
  return out;
}

export function saveCart(cart: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // restricted storage or quota
  }
}

export function clearCart(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CART_KEY);
  } catch {
    // restricted storage
  }
}
