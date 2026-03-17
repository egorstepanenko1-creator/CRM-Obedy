/**
 * Public API endpoints — all HTTP via unified client.
 * Returns raw response shapes; callers or contract layer map to UI types.
 */

import { request, getBaseUrl } from "./client";
import type { MenuResponseRaw } from "../contracts/menu";
import type { SlotsResponseRaw } from "../contracts/slots";

export { getBaseUrl };

export async function getMenuRaw(
  cityId: string,
  slotId: string,
  date: string
): Promise<MenuResponseRaw | null> {
  const path = `/public/menu?cityId=${encodeURIComponent(cityId)}&slotId=${encodeURIComponent(slotId)}&date=${encodeURIComponent(date)}`;
  const data = await request<MenuResponseRaw | null>({ path, method: "GET" });
  return data;
}

export async function getSlotsRaw(cityId: string, date?: string): Promise<SlotsResponseRaw> {
  let path = `/public/slots?cityId=${encodeURIComponent(cityId)}`;
  if (date) path += `&date=${encodeURIComponent(date)}`;
  return request<SlotsResponseRaw>({ path, method: "GET" });
}

export async function getCitiesRaw(): Promise<{ cities: { id: string; name: string }[] }> {
  return request({ path: "/public/cities", method: "GET" });
}

export async function getPromosRaw(): Promise<{ promos: { id: string; title: string; description?: string; imageUrl?: string; linkUrl?: string; position: number }[] }> {
  return request({ path: "/public/promos", method: "GET" });
}

export interface CreateOrderBodyRaw {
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
}

export async function createOrderRaw(
  body: CreateOrderBodyRaw
): Promise<{ ok: true; orderId: string; currentStreak?: number }> {
  return request({
    path: "/public/orders",
    method: "POST",
    body,
  });
}

export type MeResponseRaw = {
  ok: boolean;
  user: { id: string; role: string; phone?: string };
  profile?: { name?: string | null; defaultAddress?: string | null; ordersCount?: number; totalSpent?: number };
  profileComplete?: boolean;
  company?: unknown;
};

export async function getMeRaw(): Promise<MeResponseRaw> {
  return request<MeResponseRaw>({
    path: "/me",
    method: "GET",
    auth: "customer",
  });
}

export async function getMeOrdersRaw(): Promise<{ orders: unknown[] }> {
  return request<{ orders: unknown[] }>({
    path: "/me/orders",
    method: "GET",
    auth: "customer",
  });
}

export interface RepeatOrderBody {
  cityId: string;
  slotId: string;
  deliveryDate: string;
  applyBoxPricing?: boolean;
}

export interface RepeatOrderResponse {
  ok: true;
  result: "DRAFT" | "PARTIAL";
  draft: {
    cityId: string;
    slotId: string;
    deliveryDate: string;
    applyBoxPricing: boolean;
    items: { dishId: string; qty: number }[];
  };
  diff?: {
    removed: { dishId: string; name: string; category: string; reason: string }[];
    suggestions?: Record<string, { dishId: string; name: string; price: number; lineType?: string }[]>;
  };
  pricingPreview?: {
    totalPrice: number;
    minOrderMet: boolean;
    boxPricingApplied: boolean;
    boxPrice: number | null;
  };
  warnings: { code: string; message: string }[];
}

export async function repeatOrderRaw(
  orderId: string,
  body: RepeatOrderBody
): Promise<RepeatOrderResponse> {
  return request<RepeatOrderResponse>({
    path: `/me/orders/${orderId}/repeat`,
    method: "POST",
    body,
    auth: "customer",
  });
}

export async function updateProfileRaw(body: { name?: string; defaultAddress?: string }): Promise<{ ok: boolean }> {
  return request({ path: "/me/profile", method: "PATCH", body, auth: "customer" });
}

export async function submitOnboardingQuizRaw(body: {
  allergies?: string[];
  goal?: string;
  preferences?: Record<string, unknown>;
}): Promise<{ ok: boolean }> {
  return request({ path: "/me/onboarding/quiz", method: "POST", body, auth: "customer" });
}

export async function submitEitherOrRaw(body: {
  cityId: string;
  leftDishId: string;
  rightDishId: string;
  chosenDishId: string;
  context?: { slot?: string; date?: string; lineType?: string };
}): Promise<{ ok: boolean }> {
  return request({ path: "/me/preferences/either-or", method: "POST", body, auth: "customer" });
}

export async function getOrderRatingRaw(orderId: string): Promise<{ ok: boolean; rating: unknown } | null> {
  try {
    return await request<{ ok: boolean; rating: unknown }>({
      path: `/me/orders/${orderId}/rating`,
      method: "GET",
      auth: "customer",
    });
  } catch {
    return null;
  }
}

export async function submitOrderRatingRaw(
  orderId: string,
  body: { kitchenStars: number; deliveryStars: number; menuStars: number; comment?: string }
): Promise<{ ok: boolean }> {
  return request({
    path: `/me/orders/${orderId}/rating`,
    method: "POST",
    body,
    auth: "customer",
  });
}

export async function requestCodeRaw(phone: string): Promise<void> {
  await request({ path: "/auth/request-code", method: "POST", body: { phone } });
}

export async function verifyCodeRaw(
  phone: string,
  code: string
): Promise<{ token: string; user: { id: string; role: string } }> {
  return request({ path: "/auth/verify-code", method: "POST", body: { phone, code } });
}

export async function devBypassAdminRaw(): Promise<{ token: string; user: { role: string } } | null> {
  try {
    return await request({ path: "/auth/dev-bypass", method: "POST" });
  } catch {
    return null;
  }
}

export async function submitSubscriptionLeadRaw(body: {
  name: string;
  phone: string;
  consent: true;
}): Promise<{ ok: boolean }> {
  return request({
    path: "/public/subscription-lead",
    method: "POST",
    body: { name: body.name.trim(), phone: body.phone.trim(), consent: true },
  });
}
