"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { useAuth } from "../../../lib/auth";
import { formatRuble, formatSlotTime, getDateKey, getTomorrowDate } from "../../../lib/format";
import { usePolling, formatUpdatedTime } from "../../../lib/hooks/usePolling";
import { UI_TEXT } from "../../../lib/i18n";
import { buildKitchenPlan, type SlotGroup } from "../../../lib/admin/kitchenPlan";
import { displayCityName } from "../../../lib/adminSafeError";

type City = { id: string; name: string };
type Slot = { id: string; name: string; startTime?: string | null; endTime?: string | null };
type AdminSlot = { id: string; cityId: string; name: string; startTime: string | null; endTime: string | null; maxOrdersPerDay: number | null };

type OrderItem = { id: string; dishId: string; name: string; category: string; quantity: number };
type Order = {
  id: string;
  status: string;
  totalPrice: number;
  foodCost?: number | null;
  grossMargin?: number | null;
  items: OrderItem[];
};

type OrdersResponse = { ok: boolean; orders: Order[] };
type KitchenLoadSlot = { slotId: string; slotName: string; startTime: string | null; endTime: string | null; ordersCount: number };
type KitchenLoadResponse = { ok: boolean; slots: KitchenLoadSlot[] };
type AdminSlotsResponse = { ok: boolean; slots: AdminSlot[] };

const ACTIVE_STATUSES = ["NEW", "CONFIRMED", "DELIVERED"];
const ACTIVE_ONLY_STATUSES = ["NEW", "CONFIRMED"];
const TOMORROW_ACTIVE_STATUSES = ["NEW", "CONFIRMED"];

/** Не показывать пользователю stack trace и длинные технические сообщения. */
function safeErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const m = err.message ?? "";
  if (m.length > 120 || m.includes("\n") || m.includes(" at ")) return fallback;
  return m;
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="h-4 w-24 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-8 w-16 animate-pulse rounded bg-muted" />
    </div>
  );
}

function SkeletonSlotList() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { token, loading } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [adminSlots, setAdminSlots] = useState<AdminSlot[]>([]);
  const [loadToday, setLoadToday] = useState<KitchenLoadSlot[] | null>(null);
  const [loadTomorrow, setLoadTomorrow] = useState<KitchenLoadSlot[] | null>(null);
  const [todayOrders, setTodayOrders] = useState<Order[]>([]);
  const [tomorrowOrdersBySlot, setTomorrowOrdersBySlot] = useState<Order[][]>([]);
  const [tomorrowSlotIds, setTomorrowSlotIds] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollingOn, setPollingOn] = useState(true);
  const [todayActiveOnly, setTodayActiveOnly] = useState(false);

  const todayDate = getDateKey(new Date());
  const tomorrowDate = getTomorrowDate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiFetch<{ cities: City[] }>("/public/cities");
        const list = res.cities ?? [];
        setCities(list);
        if (list.length && !cityId) setCityId(list[0].id);
      } catch (err: unknown) {
        setError(safeErrorMessage(err, UI_TEXT.dataLoadFailed));
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!cityId) return;
    const loadSlots = async () => {
      try {
        const [pub, admin] = await Promise.all([
          apiFetch<{ slots: Slot[] }>(`/public/slots?cityId=${cityId}`),
          apiFetch<AdminSlotsResponse>("/admin/slots"),
        ]);
        setSlots(pub.slots ?? []);
        setAdminSlots((admin.slots ?? []).filter((s) => s.cityId === cityId));
      } catch (err: unknown) {
        setError(safeErrorMessage(err, UI_TEXT.slotsLoadFailed));
      }
    };
    loadSlots();
  }, [cityId]);

  const loadDashboard = useCallback(async () => {
    if (process.env.NODE_ENV !== "production") console.debug("Polling refresh: admin/dashboard");
    if (!cityId) return;
    setLoadingData(true);
    setError(null);
    try {
      const [loadTodayRes, loadTomorrowRes] = await Promise.all([
        apiFetch<KitchenLoadResponse>(`/admin/kitchen/load?cityId=${encodeURIComponent(cityId)}&date=${todayDate}`),
        apiFetch<KitchenLoadResponse>(`/admin/kitchen/load?cityId=${encodeURIComponent(cityId)}&date=${tomorrowDate}`),
      ]);
      const todaySlots = loadTodayRes.slots ?? [];
      const tomorrowSlots = loadTomorrowRes.slots ?? [];
      setLoadToday(todaySlots);
      setLoadTomorrow(tomorrowSlots);

      const slotIds = [...new Set([...todaySlots.map((s) => s.slotId), ...tomorrowSlots.map((s) => s.slotId)])];
      const pubSlots = await apiFetch<{ slots: Slot[] }>(`/public/slots?cityId=${cityId}`);
      const slotList = slotIds.length ? slotIds : pubSlots.slots?.map((s) => s.id) ?? [];

      if (slotList.length === 0) {
        setTodayOrders([]);
        setTomorrowOrdersBySlot([]);
        setTomorrowSlotIds([]);
        setLoadingData(false);
        return;
      }

      const todayOrdersBySlot = await Promise.all(
        slotList.map((slotId) =>
          apiFetch<OrdersResponse>(`/admin/orders?cityId=${encodeURIComponent(cityId)}&slotId=${encodeURIComponent(slotId)}&date=${todayDate}`)
        )
      );
      const tomorrowResponses = await Promise.all(
        slotList.map((slotId) =>
          apiFetch<OrdersResponse>(`/admin/orders?cityId=${encodeURIComponent(cityId)}&slotId=${encodeURIComponent(slotId)}&date=${tomorrowDate}`)
        )
      );

      setTodayOrders(todayOrdersBySlot.flatMap((r) => r.orders ?? []));
      setTomorrowSlotIds(slotList);
      setTomorrowOrdersBySlot(tomorrowResponses.map((r) => r.orders ?? []));
    } catch (err: unknown) {
      setError(safeErrorMessage(err, UI_TEXT.dataLoadFailed));
    } finally {
      setLoadingData(false);
    }
  }, [cityId, todayDate, tomorrowDate]);

  const { lastUpdated, triggerRefresh } = usePolling(
    loadDashboard,
    15_000,
    pollingOn && !!token && !loading && !!cityId
  );

  useEffect(() => {
    if (!loading && token && cityId) void triggerRefresh();
  }, [loading, token, cityId, triggerRefresh]);

  const todayStatuses = todayActiveOnly ? ACTIVE_ONLY_STATUSES : ACTIVE_STATUSES;
  const todayActive = todayOrders.filter((o) => todayStatuses.includes(o.status));
  const todayCancelled = todayOrders.filter((o) => o.status === "CANCELLED");
  const todayRevenue = todayActive.reduce((s, o) => s + (o.totalPrice ?? 0), 0);
  const todayOrdersCount = todayActive.length;
  const todayAvgCheck = todayOrdersCount > 0 ? Math.round(todayRevenue / todayOrdersCount) : 0;

  const hasCostData = todayActive.some((o) => o.foodCost != null || o.grossMargin != null);
  const totalFoodCost = todayActive.reduce((s, o) => s + (o.foodCost ?? 0), 0);
  const totalGrossMargin = todayActive.reduce((s, o) => s + (o.grossMargin ?? 0), 0);
  const grossProfit = totalGrossMargin !== 0 ? totalGrossMargin : todayRevenue - totalFoodCost;
  const marginPct = todayRevenue > 0 ? Math.round((grossProfit / todayRevenue) * 100) : 0;

  const tomorrowSlotGroups: SlotGroup[] = tomorrowSlotIds.map((slotId, i) => {
    const orders = (tomorrowOrdersBySlot[i] ?? []).filter((o) => TOMORROW_ACTIVE_STATUSES.includes(o.status));
    const loadSlot = loadTomorrow?.find((s) => s.slotId === slotId);
    const pubSlot = slots.find((s) => s.id === slotId);
    const label = loadSlot
      ? formatSlotTime(loadSlot.startTime, loadSlot.endTime, loadSlot.slotName)
      : pubSlot
        ? formatSlotTime(pubSlot.startTime ?? null, pubSlot.endTime ?? null, pubSlot.name)
        : slotId;
    return {
      slotId,
      slotLabel: label,
      orders: orders.map((o) => ({ id: o.id, items: o.items })),
    };
  });
  const tomorrowActiveCount = tomorrowOrdersBySlot.flat().filter((o) => TOMORROW_ACTIVE_STATUSES.includes(o.status)).length;
  const tomorrowPlan = tomorrowSlotGroups.some((g) => g.orders.length > 0) ? buildKitchenPlan(tomorrowSlotGroups) : null;
  const tomorrowPortions = tomorrowPlan?.totalPortions ?? 0;

  const maxBySlotId = new Map(adminSlots.map((s) => [s.id, s.maxOrdersPerDay]));
  const tomorrowRemaining = loadTomorrow
    ? loadTomorrow.reduce((sum, s) => {
        const max = maxBySlotId.get(s.slotId) ?? null;
        if (max == null) return sum;
        return sum + Math.max(0, max - s.ordersCount);
      }, 0)
    : null;

  if (!token && !loading) return null;

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Дашборд</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          {(cities ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {displayCityName(c.name)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void triggerRefresh()}
          disabled={loadingData}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {loadingData ? "Обновление…" : "Обновить"}
        </button>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={pollingOn}
            onChange={(e) => setPollingOn(e.target.checked)}
            className="rounded border-input"
          />
          Автообновление
        </label>
        {lastUpdated && (
          <span className="text-xs text-muted-foreground">
            Обновлено: {formatUpdatedTime(lastUpdated)}
          </span>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-destructive/50 bg-destructive/10 p-4">
          <p className="font-medium text-destructive">Не удалось загрузить дашборд</p>
          <p className="mt-1 text-sm text-destructive/90">{error}</p>
          <button
            type="button"
            onClick={() => { setError(null); void loadDashboard(); }}
            className="mt-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90"
          >
            Повторить
          </button>
        </div>
      )}

      {!error && loadingData && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
          <div className="mt-6">
            <div className="mb-2 h-5 w-32 animate-pulse rounded bg-muted" />
            <SkeletonSlotList />
          </div>
        </>
      )}

      {!error && !loadingData && (
        <>
          <section className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Сегодня</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Заказы сегодня</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{todayOrdersCount}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Выручка</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{formatRuble(todayRevenue)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Средний чек</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{formatRuble(todayAvgCheck)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Отменено</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{todayCancelled.length}</p>
              </div>
              {hasCostData && (
                <>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-sm font-medium text-muted-foreground">Валовая прибыль</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{formatRuble(grossProfit)}</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-sm font-medium text-muted-foreground">Маржа %</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{marginPct}%</p>
                  </div>
                </>
              )}
            </div>
            {!hasCostData && (
              <p className="mt-2 text-sm text-muted-foreground">
                Прибыль появится после настройки себестоимости блюд.
              </p>
            )}

            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={todayActiveOnly}
                onChange={(e) => setTodayActiveOnly(e.target.checked)}
                className="rounded border-input"
              />
              Только активные заказы
            </label>

            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-foreground">Загрузка слотов</h3>
              {loadToday && loadToday.length > 0 ? (
                <div className="space-y-2">
                  {(loadToday ?? []).map((s) => {
                    const max = maxBySlotId.get(s.slotId) ?? null;
                    const label = formatSlotTime(s.startTime, s.endTime, s.slotName);
                    const pct = max != null && max > 0 ? Math.round((s.ordersCount / max) * 100) : null;
                    return (
                      <div key={s.slotId} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-3 py-2">
                        <span className="min-w-[100px] text-sm font-medium text-foreground">{label}</span>
                        <span className="tabular-nums text-foreground">{s.ordersCount}</span>
                        {pct != null && (
                          <span className="text-sm text-muted-foreground">({pct}%)</span>
                        )}
                        {max != null && (
                          <div className="flex-1 min-w-[120px] max-w-[200px]">
                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${Math.min(100, (s.ordersCount / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">На выбранную дату заказов нет</p>
              )}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-3 text-lg font-semibold text-foreground">Завтра</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Заказы на завтра</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{tomorrowActiveCount}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm font-medium text-muted-foreground">Порций к приготовлению</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{tomorrowPortions}</p>
              </div>
              {tomorrowRemaining != null && (
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-sm font-medium text-muted-foreground">Свободно мест</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{tomorrowRemaining}</p>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/admin/kitchen"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Открыть кухню
              </Link>
              <Link
                href="/admin/orders"
                className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                Открыть заказы
              </Link>
              <Link
                href="/admin/menu-day"
                className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                Меню на завтра
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
