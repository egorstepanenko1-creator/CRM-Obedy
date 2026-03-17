/**
 * Правило предзаказов: до 21:00 — базовая ёмкость слота, после 21:00 — + N дополнительных мест.
 * CUTOFF_HOUR — час (0–23) в локальном времени сервера; по умолчанию 21.
 * EXTRA_CAPACITY_AFTER_CUTOFF — сколько мест добавляется после cutoff; по умолчанию 10.
 */
const CUTOFF_HOUR = Math.min(23, Math.max(0, parseInt(process.env.CUTOFF_HOUR ?? '21', 10) || 21));
const EXTRA_CAPACITY_AFTER_CUTOFF = Math.max(0, parseInt(process.env.EXTRA_CAPACITY_AFTER_CUTOFF ?? '10', 10) || 10);

export function getCutoffHour(): number {
  return CUTOFF_HOUR;
}

export function getExtraCapacityAfterCutoff(): number {
  return EXTRA_CAPACITY_AFTER_CUTOFF;
}

/** Является ли текущий момент «после cutoff» для даты доставки deliveryDate (YYYY-MM-DD). */
export function isAfterCutoffForDeliveryDate(deliveryDateKey: string): boolean {
  const delivery = new Date(deliveryDateKey + 'T12:00:00.000Z');
  const prevDay = new Date(delivery.getTime() - 24 * 60 * 60 * 1000);
  prevDay.setHours(CUTOFF_HOUR, 0, 0, 0);
  return new Date() >= prevDay;
}

export function getEffectiveCapacity(
  maxOrdersPerDay: number | null,
  currentCount: number,
  deliveryDateKey: string
): { effective: number; remaining: number } {
  const base = maxOrdersPerDay ?? 0;
  const afterCutoff = isAfterCutoffForDeliveryDate(deliveryDateKey);
  const effective = afterCutoff ? base + EXTRA_CAPACITY_AFTER_CUTOFF : base;
  const remaining = Math.max(0, effective - currentCount);
  return { effective, remaining };
}
