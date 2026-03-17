/**
 * Kitchen production plan — aggregate order items by dish for a selected date (and optionally slot).
 * Frontend-only aggregation; uses existing admin orders data.
 */

export type OrderItemInput = {
  dishId: string;
  name: string;
  category: string;
  quantity: number;
};

export type OrderInput = {
  id: string;
  items: OrderItemInput[];
};

export type SlotGroup = {
  slotId: string;
  slotLabel: string;
  orders: OrderInput[];
};

export type DishRow = {
  dishId: string;
  name: string;
  category: string;
  qty: number;
  slotBreakdown?: { label: string; qty: number }[];
};

export type KitchenPlan = {
  totalOrders: number;
  totalPortions: number;
  uniqueDishes: number;
  rows: DishRow[];
  totalsByCategory: Record<string, number>;
};

const CATEGORY_ORDER = ["SOUP", "MAIN", "SALAD", "EXTRA"] as const;
const CATEGORY_LABELS: Record<string, string> = {
  SOUP: "Супы",
  MAIN: "Горячее",
  SALAD: "Салаты",
  EXTRA: "Дополнительно",
};

function categorySortKey(cat: string): number {
  const i = CATEGORY_ORDER.indexOf(cat as (typeof CATEGORY_ORDER)[number]);
  return i >= 0 ? i : 999;
}

/**
 * Build production plan from orders. When multiple slot groups are passed (e.g. "Все слоты"),
 * totals are merged and slotBreakdown per dish is filled.
 */
export function buildKitchenPlan(slotGroups: SlotGroup[]): KitchenPlan {
  const allOrders = slotGroups.flatMap((g) => g.orders);
  const totalOrders = allOrders.length;

  const byDish = new Map<
    string,
    { dishId: string; name: string; category: string; qty: number; bySlot: Map<string, number> }
  >();

  for (const group of slotGroups) {
    for (const order of group.orders) {
      for (const item of order.items) {
        const key = item.dishId;
        const existing = byDish.get(key);
        if (!existing) {
          const bySlot = new Map<string, number>();
          bySlot.set(group.slotLabel, item.quantity);
          byDish.set(key, {
            dishId: item.dishId,
            name: item.name,
            category: item.category,
            qty: item.quantity,
            bySlot,
          });
        } else {
          existing.qty += item.quantity;
          const slotQty = existing.bySlot.get(group.slotLabel) ?? 0;
          existing.bySlot.set(group.slotLabel, slotQty + item.quantity);
        }
      }
    }
  }

  const rows: DishRow[] = Array.from(byDish.values()).map((d) => ({
    dishId: d.dishId,
    name: d.name,
    category: d.category,
    qty: d.qty,
    slotBreakdown:
      slotGroups.length > 1
        ? Array.from(d.bySlot.entries()).map(([label, qty]) => ({ label, qty }))
        : undefined,
  }));

  rows.sort((a, b) => {
    const catDiff = categorySortKey(a.category) - categorySortKey(b.category);
    if (catDiff !== 0) return catDiff;
    return b.qty - a.qty;
  });

  const totalPortions = rows.reduce((s, r) => s + r.qty, 0);
  const totalsByCategory: Record<string, number> = {};
  for (const r of rows) {
    totalsByCategory[r.category] = (totalsByCategory[r.category] ?? 0) + r.qty;
  }

  return {
    totalOrders,
    totalPortions,
    uniqueDishes: rows.length,
    rows,
    totalsByCategory,
  };
}

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function getCategoryOrder(): readonly string[] {
  return CATEGORY_ORDER;
}
