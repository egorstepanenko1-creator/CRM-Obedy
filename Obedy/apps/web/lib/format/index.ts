/**
 * Centralized formatting helpers — date, ruble, slot time.
 * Use everywhere to avoid duplication.
 */

/** YYYY-MM-DD from Date. */
export function getDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Только dev: подмена "сейчас" для теста заказов.
 * - Если задан NEXT_PUBLIC_DEV_NOW_OVERRIDE (ISO строка) — используем её.
 * - Иначе при NEXT_PUBLIC_FORCE_ORDERS_OPEN=true считаем "сейчас" = сегодня 12:00 (заказы ещё открыты).
 * В production всегда null.
 */
export function getDevNow(): Date | null {
  if (typeof process === "undefined" || process.env.NODE_ENV === "production") return null;
  const s = (process.env.NEXT_PUBLIC_DEV_NOW_OVERRIDE ?? "").trim();
  if (s) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (process.env.NEXT_PUBLIC_FORCE_ORDERS_OPEN !== "false") {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    return today;
  }
  return null;
}

/** "Сейчас" для логики заказов: в dev может быть подменено через DEV_NOW_OVERRIDE. */
export function getNowForDev(): Date {
  const dev = getDevNow();
  return dev ?? new Date();
}

/** Tomorrow's date as YYYY-MM-DD. В dev при DEV_NOW_OVERRIDE — завтра от этой даты. */
export function getTomorrowDate(): string {
  const t = new Date(getNowForDev().getTime());
  t.setDate(t.getDate() + 1);
  return getDateKey(t);
}

/** Human-readable delivery date (e.g. "Завтра, 5 марта"). */
export function formatDeliveryDate(dateStr: string | undefined | null): string {
  if (!dateStr || typeof dateStr !== "string") return "";
  const d = new Date(dateStr + "T12:00:00");
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  if (d.getTime() === tomorrow.getTime()) {
    return "Завтра, " + d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  }
  if (d.getTime() === today.getTime()) {
    return "Сегодня, " + d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
  }
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}

/** Format number as rubles (e.g. "350 ₽"). Safe for undefined/NaN. */
export function formatRuble(value: unknown): string {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return `${safe} ₽`;
}

/** Slot time range label (e.g. "12:00–14:00" or slot name). */
export function formatSlotTime(startTime: string | null, endTime: string | null, fallbackName: string): string {
  if (startTime && endTime) return `${startTime}–${endTime}`;
  return fallbackName;
}
