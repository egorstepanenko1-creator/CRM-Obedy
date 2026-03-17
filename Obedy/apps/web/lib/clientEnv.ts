/**
 * Client-side env: no localhost, no secrets. All links from env.
 */

export const VK_URL = process.env.NEXT_PUBLIC_VK_URL ?? "https://vk.com";
export const PHONE = process.env.NEXT_PUBLIC_PHONE ?? "";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
export const SHOW_CITY_PICKER = process.env.NEXT_PUBLIC_SHOW_CITY_PICKER === "true";
export const DEFAULT_CITY_SLUG = process.env.NEXT_PUBLIC_DEFAULT_CITY_SLUG ?? "";
export const DEFAULT_SLOT_TODAY = process.env.NEXT_PUBLIC_DEFAULT_SLOT_NAME_TODAY ?? "today_day";
export const DEFAULT_SLOT_TOMORROW = process.env.NEXT_PUBLIC_DEFAULT_SLOT_NAME_TOMORROW ?? "tomorrow_day";

/** Dev/staging: show dev login hint and test-user button. Never true in production. */
export const DEV_LOGIN_ENABLED =
  (USE_MOCK || process.env.NEXT_PUBLIC_DEV_LOGIN === "true") &&
  typeof process.env.NODE_ENV !== "undefined" &&
  process.env.NODE_ENV !== "production";

/**
 * Dev-only: при true игнорировать закрытие заказов (21:00) для тестов.
 * В production не действует.
 */
export const FORCE_ORDERS_OPEN =
  typeof process !== "undefined" &&
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_FORCE_ORDERS_OPEN === "true";

/**
 * Dev-only: подмена "сейчас" для теста заказов на завтра (ISO строка, напр. 2026-03-06T00:00:00).
 * При 00:00 таймер показывает ~21 ч до закрытия. В production не используется.
 */
export const DEV_NOW_OVERRIDE =
  typeof process !== "undefined" && process.env.NODE_ENV !== "production"
    ? (process.env.NEXT_PUBLIC_DEV_NOW_OVERRIDE ?? "").trim() || null
    : null;
