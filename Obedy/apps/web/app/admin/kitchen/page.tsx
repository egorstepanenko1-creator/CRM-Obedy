"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { safeErrorMessage, displayCityName } from "../../../lib/adminSafeError";
import { useAuth } from "../../../lib/auth";
import { getTomorrowDate } from "../../../lib/format";
import { formatSlotTime } from "../../../lib/format";
import { usePolling, formatUpdatedTime } from "../../../lib/hooks/usePolling";
import {
  buildKitchenPlan,
  getCategoryLabel,
  type KitchenPlan,
  type SlotGroup,
} from "../../../lib/admin/kitchenPlan";

type City = { id: string; name: string };
type Slot = { id: string; name: string; startTime?: string | null; endTime?: string | null };

type OrderItem = {
  id: string;
  dishId: string;
  name: string;
  category: string;
  quantity: number;
};

type Order = {
  id: string;
  items: OrderItem[];
  status: string;
};

type OrdersResponse = { ok: boolean; orders: Order[] };

const ACTIVE_STATUSES = ["NEW", "CONFIRMED"];
const STORAGE_KEY_PREFIX = "kitchen_done_";

function getDoneSet(dateKey: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${dateKey}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function setDoneSet(dateKey: string, ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${dateKey}`,
      JSON.stringify(Array.from(ids))
    );
  } catch {
    // restricted storage or quota
  }
}

function SkeletonList() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-8 w-12 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export default function AdminKitchenPage() {
  const { token, loading } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [cityId, setCityId] = useState("");
  const [date, setDate] = useState("");
  const [slotFilter, setSlotFilter] = useState<string>(""); // "" = все слоты
  const [slotGroups, setSlotGroups] = useState<SlotGroup[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set());
  const [pollingOn, setPollingOn] = useState(true);

  useEffect(() => {
    setDate(getTomorrowDate());
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiFetch<{ cities: City[] }>("/public/cities");
        const list = res.cities ?? [];
        setCities(list);
        if (list.length && !cityId) setCityId(list[0].id);
      } catch (err: unknown) {
        setError(safeErrorMessage(err, "Не удалось загрузить города. Попробуйте ещё раз."));
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!cityId) return;
    const loadSlots = async () => {
      try {
        const res = await apiFetch<{ slots: Slot[] }>(`/public/slots?cityId=${cityId}`);
        const list = res.slots ?? [];
        setSlots(list);
        if (!slotFilter && list.length) setSlotFilter("");
      } catch (err: unknown) {
        setError(safeErrorMessage(err, "Не удалось загрузить слоты. Попробуйте ещё раз."));
      }
    };
    loadSlots();
  }, [cityId]);

  const loadKitchenData = useCallback(async () => {
    if (process.env.NODE_ENV !== "production") console.debug("Polling refresh: admin/kitchen");
    if (!cityId || !date) return;
    setLoadingData(true);
    setError(null);
    try {
      const slotsToFetch =
        slotFilter === ""
          ? slots
          : slots.filter((s) => s.id === slotFilter);
      if (slotsToFetch.length === 0 && slotFilter !== "") {
        setSlotGroups([]);
        setLoadingData(false);
        return;
      }

      const groups: SlotGroup[] = [];
      for (const slot of slotsToFetch) {
        const qs = new URLSearchParams({ cityId, slotId: slot.id, date }).toString();
        const res = await apiFetch<OrdersResponse>(`/admin/orders?${qs}`);
        const orders = (res.orders ?? []).filter((o) =>
          ACTIVE_STATUSES.includes(o.status)
        );
        const label = formatSlotTime(
          slot.startTime ?? null,
          slot.endTime ?? null,
          slot.name
        );
        groups.push({ slotId: slot.id, slotLabel: label, orders });
      }
      setSlotGroups(groups);
    } catch (err: unknown) {
      setError(
        safeErrorMessage(err, "Не удалось загрузить данные кухни. Попробуйте ещё раз.")
      );
    } finally {
      setLoadingData(false);
    }
  }, [cityId, date, slotFilter, slots]);

  const { lastUpdated, triggerRefresh } = usePolling(
    loadKitchenData,
    15_000,
    pollingOn && !!token && !loading && !!cityId && !!date
  );

  useEffect(() => {
    if (!loading && token && cityId && date) void triggerRefresh();
  }, [loading, token, cityId, date, slotFilter, triggerRefresh]);

  useEffect(() => {
    setDoneIds(getDoneSet(date));
  }, [date]);

  const plan: KitchenPlan | null = useMemo(
    () => (slotGroups.length > 0 ? buildKitchenPlan(slotGroups) : null),
    [slotGroups]
  );

  const handleToggleDone = (dishId: string) => {
    setDoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(dishId)) next.delete(dishId);
      else next.add(dishId);
      setDoneSet(date, next);
      return next;
    });
  };

  const handleClearAllDone = () => {
    setDoneIds(new Set());
    setDoneSet(date, new Set());
  };

  const handlePrint = () => {
    window.print();
  };

  if (!token && !loading) return null;

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <style>{`@media print { aside, .admin-no-print { display: none !important; } main { margin-left: 0 !important; padding-left: 0 !important; } .kitchen-print-area { font-size: 1.25rem !important; } }`}</style>
      <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl admin-no-print">
        Кухня
      </h1>

      <div className="admin-no-print mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-base"
        >
          {(cities ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {displayCityName(c.name)}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-base"
        />
        <select
          value={slotFilter}
          onChange={(e) => setSlotFilter(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-base"
        >
          <option value="">Все слоты</option>
          {(slots ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {formatSlotTime(s.startTime ?? null, s.endTime ?? null, s.name)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void triggerRefresh()}
          disabled={loadingData}
          className="rounded-lg bg-primary px-4 py-2 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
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
        <button
          type="button"
          onClick={handleClearAllDone}
          className="rounded-lg border border-input bg-background px-4 py-2 text-base font-medium hover:bg-muted"
        >
          Снять все отметки
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="rounded-lg border border-input bg-background px-4 py-2 text-base font-medium hover:bg-muted"
        >
          Печать
        </button>
      </div>

      {error && (
        <div className="admin-no-print mt-4 rounded-xl border border-destructive/50 bg-destructive/10 p-4">
          <p className="text-base font-medium text-destructive">
            Не удалось загрузить данные кухни
          </p>
          <button
            type="button"
            onClick={loadKitchenData}
            className="mt-2 rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90"
          >
            Повторить
          </button>
        </div>
      )}

      {!error && loadingData && (
        <div className="admin-no-print mt-6">
          <SkeletonList />
        </div>
      )}

      {!error && !loadingData && plan && plan.rows.length === 0 && (
        <div className="admin-no-print mt-6 rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-lg text-muted-foreground">
            На выбранную дату заказов нет
          </p>
        </div>
      )}

      {!error && !loadingData && plan && plan.rows.length > 0 && (
        <>
          <div className="admin-no-print mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium text-muted-foreground">Заказов</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground md:text-3xl">
                {plan.totalOrders}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium text-muted-foreground">
                Порций всего
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground md:text-3xl">
                {plan.totalPortions}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-medium text-muted-foreground">Позиций</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground md:text-3xl">
                {plan.uniqueDishes}
              </p>
            </div>
          </div>

          <div className="kitchen-print-area mt-6 space-y-6">
            {(() => {
              const byCategory = new Map<string, typeof plan.rows>();
              for (const row of plan.rows) {
                const cat = row.category || "OTHER";
                if (!byCategory.has(cat)) byCategory.set(cat, []);
                byCategory.get(cat)!.push(row);
              }
              const categoryOrder = ["SOUP", "MAIN", "SALAD", "EXTRA"];
              const sortedCats = Array.from(byCategory.keys()).sort(
                (a, b) =>
                  (categoryOrder.indexOf(a) >= 0 ? categoryOrder.indexOf(a) : 99) -
                  (categoryOrder.indexOf(b) >= 0 ? categoryOrder.indexOf(b) : 99)
              );
              return sortedCats.map((cat) => (
                <section key={cat}>
                  <h2 className="mb-3 text-lg font-semibold text-foreground">
                    {getCategoryLabel(cat)}
                  </h2>
                  <div className="space-y-3">
                    {(byCategory.get(cat) ?? []).map((row) => (
                      <div
                        key={row.dishId}
                        className={`flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4 md:flex-nowrap ${
                          doneIds.has(row.dishId) ? "opacity-60" : ""
                        }`}
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={doneIds.has(row.dishId)}
                            onChange={() => handleToggleDone(row.dishId)}
                            className="h-5 w-5 rounded border-input"
                          />
                          <span className="text-lg font-medium text-foreground">
                            {row.name}
                          </span>
                        </label>
                        <div className="flex items-center gap-4">
                          <span className="text-2xl font-bold tabular-nums text-foreground md:text-3xl">
                            {row.qty}
                          </span>
                          {row.slotBreakdown && row.slotBreakdown.length > 0 && (
                            <span className="text-sm text-muted-foreground">
                              {row.slotBreakdown
                                .map((s) => `${s.label}: ${s.qty}`)
                                .join(", ")}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ));
            })()}
          </div>
        </>
      )}
    </div>
  );
}
