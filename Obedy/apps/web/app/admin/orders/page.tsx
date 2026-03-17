"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { useAuth } from "../../../lib/auth";
import { toast } from "../../../hooks/use-toast";
import { usePolling, formatUpdatedTime } from "../../../lib/hooks/usePolling";
import { UI_TEXT } from "../../../lib/i18n";
import { safeErrorMessage, displayCityName } from "../../../lib/adminSafeError";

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
  customerName: string;
  phone: string;
  address: string;
  comment: string | null;
  status: string;
  totalPrice: number;
  createdAt: string;
  items: OrderItem[];
};

type OrdersResponse = { ok: boolean; orders: Order[] };

const STATUS_COLUMNS: { status: string; title: string }[] = [
  { status: "NEW", title: "Новые" },
  { status: "CONFIRMED", title: "В работе" },
  { status: "DELIVERED", title: "Доставлено" },
  { status: "CANCELLED", title: "Отменено" },
];

const NEXT_ACTION: Record<string, { nextStatus: string; label: string } | null> = {
  NEW: { nextStatus: "CONFIRMED", label: "Принять" },
  CONFIRMED: { nextStatus: "DELIVERED", label: "Отметить доставленным" },
  DELIVERED: null,
  CANCELLED: null,
};

const STATUS_LABEL: Record<string, string> = {
  NEW: "Новый",
  CONFIRMED: "В работе",
  DELIVERED: "Доставлено",
  CANCELLED: "Отменён",
};

function formatSlotTime(slot: Slot | undefined): string {
  if (!slot) return "—";
  if (slot.startTime && slot.endTime) return `${slot.startTime}–${slot.endTime}`;
  return slot.name ?? "—";
}

function orderDishSummary(items: OrderItem[]): string {
  const parts = items.map((i) => i.name).filter(Boolean);
  if (parts.length === 0) return "—";
  return parts.join(" + ");
}

function OrderCard({
  order,
  slot,
  onStatusUpdate,
  updatingId,
}: {
  order: Order;
  slot: Slot | undefined;
  onStatusUpdate: (orderId: string, newStatus: string) => void;
  updatingId: string | null;
}) {
  const action = NEXT_ACTION[order.status];
  const shortId = order.id.slice(-3) || order.id;
  const statusLabel = STATUS_LABEL[order.status] ?? order.status;

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">#{shortId}</span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {statusLabel}
        </span>
      </div>
      <div className="mt-1 flex justify-end">
        <span className="text-sm font-semibold">{Number(order.totalPrice ?? 0)} ₽</span>
      </div>
      <p className="mt-1 text-sm font-medium text-foreground line-clamp-2">
        {orderDishSummary(order.items)}
      </p>
      {slot && (
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatSlotTime(slot)}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{order.address}</p>
      {order.customerName && (
        <p className="mt-0.5 text-xs text-muted-foreground">{order.customerName}</p>
      )}
      {action && (
        <button
          type="button"
          onClick={() => onStatusUpdate(order.id, action.nextStatus)}
          disabled={updatingId === order.id}
          className="mt-3 w-full rounded-lg border border-primary bg-primary/10 py-2 text-sm font-medium text-primary hover:bg-primary/20 disabled:opacity-50"
        >
          {updatingId === order.id ? "…" : action.label}
        </button>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  const { token, loading } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [cityId, setCityId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [date, setDate] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pollingOn, setPollingOn] = useState(true);
  const [activeOnly, setActiveOnly] = useState(true);

  useEffect(() => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    setDate(tomorrow.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiFetch<{ cities: City[] }>("/public/cities");
        setCities(res.cities ?? []);
        if (res.cities?.length) setCityId(res.cities[0].id);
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
        const res = await apiFetch<{ slots: Slot[] }>(`/public/slots?cityId=${cityId}`);
        setSlots(res.slots ?? []);
        if (res.slots?.length) {
          const defaultSlot = res.slots.find((s) => s.name === "tomorrow_day") ?? res.slots[0];
          setSlotId(defaultSlot.id);
        }
      } catch (err: unknown) {
        setError(safeErrorMessage(err, UI_TEXT.dataLoadFailed));
      }
    };
    loadSlots();
  }, [cityId]);

  const loadOrders = useCallback(async () => {
    if (process.env.NODE_ENV !== "production") console.debug("Polling refresh: admin/orders");
    if (!cityId || !slotId || !date) return;
    setRefreshing(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ cityId, slotId, date }).toString();
      const res = await apiFetch<OrdersResponse>(`/admin/orders?${qs}`);
      setOrders(res.orders ?? []);
    } catch (err: unknown) {
      setError(safeErrorMessage(err, UI_TEXT.dataLoadFailed));
    } finally {
      setRefreshing(false);
    }
  }, [cityId, slotId, date]);

  const { lastUpdated, triggerRefresh } = usePolling(loadOrders, 15_000, pollingOn && !!token && !loading && !!cityId && !!slotId && !!date);

  useEffect(() => {
    if (!loading && token && cityId && slotId && date) void triggerRefresh();
  }, [loading, token, cityId, slotId, date, triggerRefresh]);

  const updateStatus = async (orderId: string, newStatus: string) => {
    setUpdatingId(orderId);
    setError(null);
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      await loadOrders();
      toast({ title: "Статус обновлён" });
    } catch (err: unknown) {
      setError(safeErrorMessage(err, UI_TEXT.dataLoadFailed));
      toast({ title: "Не удалось обновить статус" });
    } finally {
      setUpdatingId(null);
    }
  };

  const columnsToShow = useMemo(
    () => (activeOnly ? STATUS_COLUMNS.filter((c) => c.status !== "DELIVERED" && c.status !== "CANCELLED") : STATUS_COLUMNS),
    [activeOnly]
  );

  const ordersByStatus = useMemo(() => {
    const map: Record<string, Order[]> = { NEW: [], CONFIRMED: [], DELIVERED: [], CANCELLED: [] };
    for (const o of orders) {
      if (map[o.status]) map[o.status].push(o);
    }
    return map;
  }, [orders]);

  const selectedSlot = useMemo(() => slots.find((s) => s.id === slotId), [slots, slotId]);

  if (!token && !loading) return null;

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-foreground">Заказы</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          {(cities ?? []).map((c) => (
            <option key={c.id} value={c.id}>{displayCityName(c.name)}</option>
          ))}
        </select>
        <select
          value={slotId}
          onChange={(e) => setSlotId(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          {(slots ?? []).map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void triggerRefresh()}
          disabled={refreshing}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {refreshing ? "Обновление…" : "Обновить"}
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
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="rounded border-input"
          />
          Только активные
        </label>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {columnsToShow.map(({ status, title }) => (
          <div key={status} className="flex flex-col">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {title}
            </h2>
            <div className="flex min-h-[120px] flex-col gap-3">
              {(ordersByStatus[status] ?? []).map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  slot={selectedSlot}
                  onStatusUpdate={updateStatus}
                  updatingId={updatingId}
                />
              ))}
              {(!ordersByStatus[status]?.length || ordersByStatus[status].length === 0) && (
                <p className="text-sm text-muted-foreground">Нет заказов</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
