/**
 * Menu contract — maps API response (MenuDay-based) to stable UI model.
 * UI must not depend on raw API shape.
 */

export type CategoryKey = "SOUP" | "MAIN" | "SALAD" | "EXTRA";

export interface DishUI {
  id: string;
  name: string;
  description: string | null;
  weightDisplay: string;
  price: number;
  imageUrl: string | null;
  calories: number | null;
  category: CategoryKey;
  isAvailable: boolean;
  isStopped: boolean;
}

export interface MenuDayUI {
  date: string;
  city: { id: string; name: string };
  slot: { id: string; name: string; startTime: string | null; endTime: string | null };
  boxPricing: { price: number } | null;
  categories: Record<CategoryKey, DishUI[]>;
}

/** Raw API response shape (backend contract). */
export interface MenuResponseRaw {
  date: string;
  city: { id: string; name: string };
  slot: {
    id: string;
    name: string;
    cutoffTime?: string | null;
    startTime?: string | null;
    endTime?: string | null;
  };
  boxPricing: { price: number } | null;
  categories: Record<CategoryKey, RawDish[]>;
}

interface RawDish {
  id: string;
  name: string;
  category: CategoryKey;
  price: number;
  weightGrams?: number;
  lineType?: string;
  description?: string | null;
  calories?: number | null;
  imageUrl?: string | null;
  photoUrl?: string | null;
  isAvailable?: boolean;
  isStopped?: boolean;
}

function rawToDishUI(raw: RawDish): DishUI {
  const weightG = raw.weightGrams ?? 0;
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? null,
    weightDisplay: weightG > 0 ? `${weightG} г` : "",
    price: raw.price,
    imageUrl: raw.imageUrl ?? raw.photoUrl ?? null,
    calories: raw.calories ?? null,
    category: raw.category,
    isAvailable: raw.isAvailable ?? true,
    isStopped: raw.isStopped ?? false,
  };
}

export function mapMenuResponseToUI(raw: MenuResponseRaw): MenuDayUI {
  const categories: Record<CategoryKey, DishUI[]> = {
    SOUP: [],
    MAIN: [],
    SALAD: [],
    EXTRA: [],
  };

  const keys: CategoryKey[] = ["SOUP", "MAIN", "SALAD", "EXTRA"];
  for (const key of keys) {
    const arr = raw.categories[key];
    const mapped = Array.isArray(arr) ? arr.map((d) => rawToDishUI(d as RawDish)) : [];
    // Уникальность: сначала по id, затем по имени (если API вернул одно блюдо с разными id)
    const seenId = new Set<string>();
    const seenName = new Set<string>();
    categories[key] = mapped.filter((d) => {
      const byId = seenId.has(d.id);
      const normName = `${d.name.trim().toLowerCase()}`;
      const byName = seenName.has(normName);
      if (byId || byName) return false;
      seenId.add(d.id);
      seenName.add(normName);
      return true;
    });
  }

  // Курник и Каша — только в Дополнительно, не в Горячем (исправление при ошибочной категории с API)
  const EXTRA_DISH_NAMES = ["курник", "каша"];
  const inMain = categories.MAIN.filter(
    (d) => !EXTRA_DISH_NAMES.includes(d.name.trim().toLowerCase())
  );
  const toExtra = categories.MAIN.filter((d) =>
    EXTRA_DISH_NAMES.includes(d.name.trim().toLowerCase())
  );
  categories.MAIN = inMain;
  const extraIds = new Set(categories.EXTRA.map((d) => d.id));
  for (const d of toExtra) {
    if (!extraIds.has(d.id)) {
      categories.EXTRA.push({ ...d, category: "EXTRA" });
      extraIds.add(d.id);
    }
  }

  return {
    date: raw.date,
    city: raw.city,
    slot: {
      id: raw.slot.id,
      name: raw.slot.name,
      startTime: raw.slot.startTime ?? null,
      endTime: raw.slot.endTime ?? null,
    },
    boxPricing: raw.boxPricing,
    categories,
  };
}
