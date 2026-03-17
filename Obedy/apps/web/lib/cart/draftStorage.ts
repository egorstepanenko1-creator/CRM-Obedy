/**
 * Checkout draft persistence — single source for checkoutDraft.
 * Draft is built from menu + cart on /menu and read first on /checkout.
 */

import type { CategoryKey, DishUI, MenuDayUI } from "../contracts/menu";
import { DRAFT_KEY } from "./storageKeys";

export interface DraftItem {
  dishId: string;
  name: string;
  category: CategoryKey;
  price: number;
  quantity: number;
}

export interface CheckoutDraft {
  cityId: string;
  slotId?: string;
  date: string;
  items: DraftItem[];
  companyId?: string;
  companySlug?: string;
}

function isCheckoutDraft(x: unknown): x is CheckoutDraft {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.cityId === "string" && typeof o.date === "string" && Array.isArray(o.items);
}

export function loadDraft(): CheckoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!isCheckoutDraft(parsed)) return null;
    const items = (parsed.items as unknown[]).map((i: unknown) => {
      const x = i as Record<string, unknown>;
      return {
        dishId: String(x.dishId ?? ""),
        name: typeof x.name === "string" ? x.name : "",
        category: (x.category as CategoryKey) ?? "EXTRA",
        price: Number(x.price) || 0,
        quantity: Number(x.quantity ?? x.qty ?? 1) || 1,
      };
    });
    return { ...parsed, items };
  } catch {
    return null;
  }
}

export function saveDraft(draft: CheckoutDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // restricted storage or quota
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // restricted storage
  }
}

export function updateDraftSlot(draft: CheckoutDraft, slotId: string): CheckoutDraft {
  const next = { ...draft, slotId };
  saveDraft(next);
  return next;
}

/** Build draft from menu and cart for /menu → checkout flow. */
export function buildDraftFromMenuAndCart(
  menu: MenuDayUI,
  cart: Record<string, number>,
  options: { companyId?: string; companySlug?: string }
): CheckoutDraft {
  const byId = new Map<string, DishUI>();
  for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
    for (const d of menu.categories[key] ?? []) byId.set(d.id, d);
  }
  const items: DraftItem[] = [];
  for (const [id, quantity] of Object.entries(cart)) {
    if (!quantity || quantity <= 0) continue;
    const dish = byId.get(id);
    if (dish) {
      items.push({
        dishId: id,
        name: dish.name,
        category: dish.category,
        price: dish.price,
        quantity,
      });
    }
  }
  const draft: CheckoutDraft = {
    cityId: menu.city.id,
    slotId: menu.slot.id,
    date: menu.date,
    items,
    ...(options.companyId && { companyId: options.companyId }),
    ...(options.companySlug && { companySlug: options.companySlug }),
  };
  return draft;
}
