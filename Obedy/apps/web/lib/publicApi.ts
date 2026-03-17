/**
 * Public API client — facade over unified api client.
 * Supports NEXT_PUBLIC_USE_MOCK; all real HTTP via lib/api.
 */

import {
  getBaseUrl,
  ApiError,
  getMenuRaw,
  getSlotsRaw,
  getCitiesRaw,
  getPromosRaw,
  createOrderRaw,
  getMeRaw,
  getMeOrdersRaw,
  repeatOrderRaw,
  updateProfileRaw,
  submitOnboardingQuizRaw,
  submitEitherOrRaw,
  getOrderRatingRaw,
  submitOrderRatingRaw,
  requestCodeRaw,
  verifyCodeRaw,
  devBypassAdminRaw,
  submitSubscriptionLeadRaw,
} from "./api";
import { mapMenuResponseToUI } from "./contracts/menu";
import { mapSlotsResponseToUI } from "./contracts/slots";
import type { MenuDayUI, MenuResponseRaw } from "./contracts/menu";
import type { SlotUI } from "./contracts/slots";
import { getDateKey } from "./format";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

/** Stable token for dev/mock login; used by "Войти тестовым пользователем" and mock verifyCode. */
export const MOCK_CLIENT_TOKEN = "mock-client-token";

export const getApiBaseUrl = getBaseUrl;
export { USE_MOCK };

export type ApiErrorCode = import("./api").ApiErrorCode;
export const PublicApiError = ApiError;

// ——— Mock ———

import {
  mockCities,
  mockPromos,
  mockSlots,
  mockMenuToday,
  mockMenuTomorrow,
  mockOrders,
  mockLatency,
} from "./mockFixtures";
import { UI_TEXT } from "./i18n";

export type CitiesResponse = { cities: { id: string; name: string }[] };
export type SlotsResponse = {
  slots: {
    id: string;
    name: string;
    cutoffTime: string;
    startTime: string;
    endTime: string;
    priceModifier?: number;
    maxOrdersPerDay?: number;
    remaining?: number;
    remainingCapacity?: number;
    incentiveType?: "NONE" | "FREE_DELIVERY" | "BONUS";
    incentiveLabel?: string;
  }[];
};
export type MenuResponse = {
  date: string;
  city: { id: string; name: string };
  slot: { id: string; name: string; cutoffTime: string; startTime: string; endTime: string };
  boxPricing: { price: number } | null;
  categories: Record<"SOUP" | "MAIN" | "SALAD" | "EXTRA", unknown[]>;
};

export type PromoBanner = {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  position: number;
};

export type PromosResponse = { promos: PromoBanner[] };

export async function getPromos(): Promise<PromosResponse> {
  if (USE_MOCK) {
    await mockLatency();
    return { promos: mockPromos };
  }
  return getPromosRaw();
}

export async function getCities(): Promise<CitiesResponse> {
  if (USE_MOCK) {
    await mockLatency();
    return mockCities;
  }
  return getCitiesRaw();
}

export async function getSlots(cityId: string, date?: string): Promise<SlotsResponse> {
  if (USE_MOCK) {
    await mockLatency();
    return mockSlots;
  }
  return getSlotsRaw(cityId, date) as Promise<SlotsResponse>;
}

export async function getMenu(cityId: string, slotId: string, date: string): Promise<MenuResponse | null> {
  if (USE_MOCK) {
    await mockLatency();
    const today = getDateKey(new Date());
    const tomorrow = getDateKey(new Date(Date.now() + 86400000));
    if (date === today) return mockMenuToday as MenuResponse;
    if (date === tomorrow) return mockMenuTomorrow as MenuResponse;
    return mockMenuTomorrow as MenuResponse;
  }
  try {
    return (await getMenuRaw(cityId, slotId, date)) as MenuResponse | null;
  } catch (e) {
    if (e instanceof ApiError && e.code === "MENU_NOT_PUBLISHED") return null;
    throw e;
  }
}

/** Returns menu as UI contract (MenuDayUI). Use for new code. */
export async function getMenuUI(cityId: string, slotId: string, date: string): Promise<MenuDayUI | null> {
  const raw = await getMenu(cityId, slotId, date);
  return raw ? mapMenuResponseToUI(raw as MenuResponseRaw) : null;
}

/** Returns slots as UI contract (SlotUI[]). Use for new code. */
export async function getSlotsUI(cityId: string, date?: string): Promise<SlotUI[]> {
  const res = await getSlots(cityId, date);
  return mapSlotsResponseToUI(res);
}

export async function createOrder(body: {
  cityId: string;
  slotId: string;
  deliveryDate: string;
  customerName: string;
  phone: string;
  address: string;
  comment?: string;
  items: { dishId: string; qty: number }[];
  applyBoxPricing?: boolean;
  companyId?: string;
  companySlug?: string;
}): Promise<{ orderId: string; currentStreak?: number }> {
  if (USE_MOCK) {
    await mockLatency();
    if (body.slotId === "mock-slot-2") {
      throw new PublicApiError(UI_TEXT.slotFull, "UNKNOWN", 400, "SLOT_FULL");
    }
    return { orderId: "mock-order-" + Date.now(), currentStreak: 1 };
  }
  return createOrderRaw(body);
}

export async function getMyOrders(): Promise<{ orders: unknown[] }> {
  if (USE_MOCK) {
    await mockLatency();
    return mockOrders;
  }
  if (typeof window !== "undefined" && !window.localStorage.getItem("client_token")) return { orders: [] };
  if (!getApiBaseUrl()) return { orders: [] };
  try {
    return await getMeOrdersRaw();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { orders: [] };
    throw e;
  }
}

export async function repeatOrder(
  orderId: string,
  body: { cityId: string; slotId: string; deliveryDate: string; applyBoxPricing?: boolean }
): Promise<Awaited<ReturnType<typeof repeatOrderRaw>>> {
  if (USE_MOCK) {
    await mockLatency();
    return {
      ok: true,
      result: "DRAFT",
      draft: {
        cityId: body.cityId,
        slotId: body.slotId,
        deliveryDate: body.deliveryDate,
        applyBoxPricing: body.applyBoxPricing ?? true,
        items: [],
      },
      warnings: [],
    };
  }
  return repeatOrderRaw(orderId, body);
}

export type MeResponse = {
  ok: boolean;
  user: { id: string; role: string; phone?: string };
  profile?: { name?: string | null; defaultAddress?: string | null; ordersCount?: number; totalSpent?: number };
  profileComplete?: boolean;
  company?: unknown;
};

export async function getMe(): Promise<MeResponse | null> {
  if (USE_MOCK) {
    await mockLatency();
    return {
      ok: true,
      user: { id: "mock-user", role: "CLIENT", phone: "+79821005974" },
      profile: { name: "Егор", defaultAddress: "ул. Примерная, 1, кв. 1" },
      profileComplete: true,
    };
  }
  if (!getApiBaseUrl()) return null;
  if (typeof window !== "undefined" && !window.localStorage.getItem("client_token")) return null;
  try {
    return await getMeRaw();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

export async function updateProfile(body: { name?: string; defaultAddress?: string }): Promise<{ ok: boolean }> {
  if (USE_MOCK) {
    await mockLatency();
    return { ok: true };
  }
  try {
    return await updateProfileRaw(body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw new PublicApiError("Войдите в аккаунт.", "UNKNOWN", 401);
    throw e;
  }
}

export async function submitOnboardingQuiz(body: {
  allergies?: string[];
  goal?: string;
  preferences?: Record<string, unknown>;
}): Promise<{ ok: boolean }> {
  if (USE_MOCK) {
    await mockLatency();
    return { ok: true };
  }
  try {
    return await submitOnboardingQuizRaw(body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw new PublicApiError("Войдите в аккаунт.", "UNKNOWN", 401);
    throw e;
  }
}

export async function submitEitherOr(body: {
  cityId: string;
  leftDishId: string;
  rightDishId: string;
  chosenDishId: string;
  context?: { slot?: string; date?: string; lineType?: string };
}): Promise<{ ok: boolean }> {
  if (USE_MOCK) {
    await mockLatency();
    return { ok: true };
  }
  try {
    return await submitEitherOrRaw(body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw new PublicApiError("Войдите в аккаунт.", "UNKNOWN", 401);
    throw e;
  }
}

export async function getOrderRating(orderId: string): Promise<{ ok: boolean; rating: unknown } | null> {
  if (USE_MOCK) return null;
  if (!getApiBaseUrl()) return null;
  if (typeof window !== "undefined" && !window.localStorage.getItem("client_token")) return null;
  return getOrderRatingRaw(orderId);
}

export async function submitOrderRating(
  orderId: string,
  body: { kitchenStars: number; deliveryStars: number; menuStars: number; comment?: string }
): Promise<{ ok: boolean }> {
  if (USE_MOCK) {
    await mockLatency();
    return { ok: true };
  }
  try {
    return await submitOrderRatingRaw(orderId, body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw new PublicApiError("Войдите в аккаунт.", "UNKNOWN", 401);
    if (e instanceof ApiError && e.status === 409) throw new PublicApiError("Вы уже оценили этот заказ.", "UNKNOWN", 409);
    throw e;
  }
}

export async function requestCode(phone: string): Promise<void> {
  if (USE_MOCK) {
    await mockLatency();
    return;
  }
  if (!getApiBaseUrl()) throw new PublicApiError("Укажите NEXT_PUBLIC_API_BASE_URL для входа.", "NETWORK_ERROR");
  await requestCodeRaw(phone);
}

export async function verifyCode(
  phone: string,
  code: string
): Promise<{ token: string; user: { id: string; role: string } }> {
  if (USE_MOCK) {
    await mockLatency();
    return { token: MOCK_CLIENT_TOKEN, user: { id: "mock-user", role: "CLIENT" } };
  }
  if (!getApiBaseUrl()) throw new PublicApiError("Укажите NEXT_PUBLIC_API_BASE_URL для входа.", "NETWORK_ERROR");
  try {
    return await verifyCodeRaw(phone, code);
  } catch (e) {
    if (e instanceof ApiError) throw new PublicApiError(e.message, e.code, e.status, e.apiCode);
    throw e;
  }
}

export async function devBypassAdmin(): Promise<{ token: string; user: { role: string } } | null> {
  if (USE_MOCK) return null;
  if (!getApiBaseUrl()) return null;
  return devBypassAdminRaw();
}

export async function submitSubscriptionLead(body: { name: string; phone: string; consent: true }): Promise<{ ok: boolean }> {
  if (USE_MOCK) {
    await mockLatency();
    return { ok: true };
  }
  if (!getApiBaseUrl()) throw new PublicApiError("Сервер недоступен. Попробуйте позже.", "NETWORK_ERROR");
  try {
    return await submitSubscriptionLeadRaw(body);
  } catch (e) {
    if (e instanceof ApiError) throw new PublicApiError(e.message, e.code, e.status, e.apiCode);
    throw e;
  }
}
