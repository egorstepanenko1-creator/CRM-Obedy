/**
 * Subscription contract — stable UI types and raw→UI mapping for subscription vertical.
 * Backend: GET /me/subscription, POST /me/subscription/activate, POST /me/auto-lunch/preview.
 */

/** Goal line for subscription (SLIM | BALANCE | POWER). */
export type SubscriptionGoal = "SLIM" | "BALANCE" | "POWER";

/** UI model: active subscription state. */
export interface SubscriptionUI {
  isActive: boolean;
  /** Present when isActive. */
  goal?: SubscriptionGoal;
  calorieTarget?: number;
  remainingDays?: number;
  freeDelivery?: boolean;
  prioritySlots?: boolean;
  /** ISO 8601, for cache/consistency. */
  updatedAt?: string;
}

/** Raw response: GET /me/subscription. */
export interface SubscriptionResponseRaw {
  isActive: boolean;
  goal?: SubscriptionGoal;
  calorieTarget?: number;
  remainingDays?: number;
  remainingLunches?: number;
  freeDelivery?: boolean;
  prioritySlots?: boolean;
  updatedAt?: string;
}

export function mapSubscriptionResponseToUI(raw: SubscriptionResponseRaw): SubscriptionUI {
  return {
    isActive: raw.isActive,
    goal: raw.goal,
    calorieTarget: raw.calorieTarget,
    remainingDays: raw.remainingDays ?? raw.remainingLunches,
    freeDelivery: raw.freeDelivery,
    prioritySlots: raw.prioritySlots,
    updatedAt: raw.updatedAt,
  };
}

/** Category for preview item (only SOUP | MAIN | SALAD in response). */
export type AutoLunchCategory = "SOUP" | "MAIN" | "SALAD";

export interface AutoLunchPreviewItemUI {
  dishId: string;
  name: string;
  category: AutoLunchCategory;
  quantity: number;
}

export interface AutoLunchPreviewUI {
  items: AutoLunchPreviewItemUI[];
  nutrition: { calories: number; protein?: number; fat?: number; carbs?: number };
  reason?: string;
  meta?: { generatedAt?: string; strategy?: string };
}

/** Raw response: POST /me/auto-lunch/preview. */
export interface AutoLunchPreviewResponseRaw {
  items: Array<{ dishId: string; name: string; category: string; quantity: number }>;
  nutrition: { calories: number; protein?: number; fat?: number; carbs?: number };
  reason?: string;
  meta?: { generatedAt?: string; strategy?: string };
}

export function mapAutoLunchPreviewToUI(raw: AutoLunchPreviewResponseRaw): AutoLunchPreviewUI {
  const categoryKey = (c: string): AutoLunchCategory =>
    c === "SOUP" || c === "MAIN" || c === "SALAD" ? c : "MAIN";
  return {
    items: (raw.items ?? []).map((i) => ({
      dishId: i.dishId,
      name: i.name,
      category: categoryKey(i.category),
      quantity: typeof i.quantity === "number" ? i.quantity : 1,
    })),
    nutrition: raw.nutrition ?? { calories: 0 },
    reason: raw.reason,
    meta: raw.meta,
  };
}

/** Body for POST /me/subscription/activate. */
export interface ActivateSubscriptionBody {
  goal: SubscriptionGoal;
  calorieTarget: number;
  daysCount: number;
}

/** Response: POST /me/subscription/activate. */
export interface ActivateSubscriptionResponseRaw {
  ok: true;
  subscription?: SubscriptionResponseRaw;
}

/** Body for POST /me/auto-lunch/preview. */
export interface AutoLunchPreviewBody {
  date: string; // YYYY-MM-DD
  cityId: string;
  slotId?: string;
  goal?: SubscriptionGoal;
  calorieTarget?: number;
}

/** sessionStorage keys for "Изменить мой обед" draft. If date changes, drop draft. */
export const AUTO_LUNCH_DRAFT_DATE = "AUTO_LUNCH_DRAFT_DATE";
export const AUTO_LUNCH_DRAFT_ITEMS = "AUTO_LUNCH_DRAFT_ITEMS";
