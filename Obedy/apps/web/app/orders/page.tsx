"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { UI_TEXT } from "../../lib/i18n";
import { getMyOrders, repeatOrder, getSlotsUI, getCities } from "../../lib/publicApi";
import { getClientToken, useClientAuth } from "../../lib/clientAuth";
import { toast } from "../../hooks/use-toast";
import { saveDraft, saveCart, type CheckoutDraft } from "../../lib/cart";
import { formatDeliveryDate, getTomorrowDate } from "../../lib/format";

const REPEAT_META_KEY = "checkoutRepeatMeta";

type OrderItem = {
  dishId: string;
  name: string;
  category: string;
  quantity: number;
  price?: number;
};

type Order = {
  id: string;
  createdAt: string;
  deliveryDate: string;
  city: { id: string; name: string };
  slot: { id: string; name: string; startTime?: string; endTime?: string };
  status: string;
  source?: string;
  totalPrice: number;
  items: OrderItem[];
  address?: string;
  comment?: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  NEW: UI_TEXT.statusNew,
  CONFIRMED: UI_TEXT.statusConfirmed,
  COOKING: UI_TEXT.statusCooking,
  READY: UI_TEXT.statusReady,
  DELIVERING: UI_TEXT.statusDelivering,
  DELIVERED: UI_TEXT.statusDelivered,
  CANCELLED: UI_TEXT.statusCancelled,
  FAILED: UI_TEXT.statusFailed,
};

function OrderStatusBadge({ status }: { status: string }) {
  const label = STATUS_LABELS[status] ?? status;
  const variant = status === "DELIVERED" ? "default" : status === "CANCELLED" || status === "FAILED" ? "secondary" : "outline";
  return <Badge variant={variant} className="text-xs">{label}</Badge>;
}

export default function OrdersPage() {
  const router = useRouter();
  const { token, loading: authLoading, setToken } = useClientAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [repeatLoadingId, setRepeatLoadingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!getClientToken()) return;
    setLoadingOrders(true);
    setError(null);
    try {
      const data = await getMyOrders();
      const list = Array.isArray(data.orders) ? (data.orders as Order[]) : [];
      if (process.env.NODE_ENV !== "production" && list.some((o) => o.totalPrice == null)) {
        console.warn("[SMOKE-FIX] Some orders had missing totalPrice; displayed as 0.");
      }
      if (process.env.NODE_ENV !== "production" && list.some((o) => o.items?.some((i) => i.price == null))) {
        console.warn("[UX-FIX] Some order items had missing price; displayed as 0.");
      }
      setOrders(list);
    } catch {
      setError(UI_TEXT.ordersLoadFailed);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && token) void loadOrders();
  }, [authLoading, token, loadOrders]);

  const { upcoming, history } = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const up: Order[] = [];
    const hist: Order[] = [];
    for (const o of orders) {
      if (o.deliveryDate >= today) up.push(o);
      else hist.push(o);
    }
    up.sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
    hist.sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate));
    return { upcoming: up, history: hist };
  }, [orders]);

  const handleRepeat = async (order: Order) => {
    setError(null);
    setRepeatLoadingId(order.id);
    try {
      const citiesRes = await getCities();
      const cities = (citiesRes?.cities ?? []) as { id: string; name: string }[];
      const cityId = order.city?.id ?? cities[0]?.id ?? "chebarkul";
      if (!cityId) {
        setError(UI_TEXT.noCities);
        return;
      }
      const tomorrow = getTomorrowDate();
      const slots = await getSlotsUI(cityId, tomorrow);
      const slot = slots.find((s) => s.name.toLowerCase().includes("tomorrow")) ?? slots[0];
      if (!slot) {
        setError("Нет доступных слотов на завтра");
        return;
      }
      const result = await repeatOrder(order.id, {
        cityId,
        slotId: slot.id,
        deliveryDate: tomorrow,
        applyBoxPricing: true,
      });
      if (!result.ok) return;

      const draft = result.draft;
      const orderItemsByDishId = new Map(order.items.map((i) => [i.dishId, i]));
      const items = (draft.items ?? []).map(({ dishId, qty }) => {
        const oi = orderItemsByDishId.get(dishId);
        return {
          dishId,
          name: oi?.name ?? "",
          category: (oi?.category as "SOUP" | "MAIN" | "SALAD" | "EXTRA") ?? "EXTRA",
          price: oi?.price ?? 0,
          quantity: qty,
        };
      });

      const checkoutDraft: CheckoutDraft = {
        cityId: draft.cityId,
        slotId: draft.slotId,
        date: draft.deliveryDate,
        items,
        companyId: (order as { companyId?: string }).companyId,
        companySlug: (order as { companySlug?: string }).companySlug,
      };
      const cart: Record<string, number> = {};
      for (const i of draft.items ?? []) cart[i.dishId] = i.qty;

      saveDraft(checkoutDraft);
      saveCart(cart);
      if (typeof window !== "undefined" && (result.diff || result.warnings?.length)) {
        window.localStorage.setItem(
          REPEAT_META_KEY,
          JSON.stringify({
            result: result.result,
            diff: result.diff,
            pricingPreview: result.pricingPreview,
            warnings: result.warnings ?? [],
          })
        );
      }
      toast({ title: UI_TEXT.repeatOrderInCart });
      router.push("/menu");
    } catch (e) {
      const msg = e instanceof Error ? e.message : UI_TEXT.ordersLoadFailed;
      setError(msg);
      toast({ title: msg });
    } finally {
      setRepeatLoadingId(null);
    }
  };

  if (!token && !authLoading) {
    return (
      <AppShell title={UI_TEXT.ordersTitle} screen="orders" backHref="/menu">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-4">{UI_TEXT.needLogin}</p>
            <Button asChild className="w-full">
              <Link href="/auth?next=/orders">{UI_TEXT.logIn}</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title={UI_TEXT.ordersTitle} screen="orders" backHref="/menu">
      <div className="space-y-6 pb-8">
        {error && (
          <Card className="border-destructive/50">
            <CardContent className="p-5">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => loadOrders()}>
                {UI_TEXT.retry}
              </Button>
            </CardContent>
          </Card>
        )}

        {loadingOrders && (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        )}

        {!loadingOrders && orders.length === 0 && !error && (
          <Card>
            <CardContent className="p-5 text-center">
              <p className="text-sm text-muted-foreground">{UI_TEXT.noOrdersYet}</p>
              <Button asChild className="mt-4">
                <Link href="/menu">{UI_TEXT.goToMenu}</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {!loadingOrders && upcoming.length > 0 && (
          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {UI_TEXT.upcomingOrders}
            </h2>
            <div className="space-y-3">
              {upcoming.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  expanded={expandedId === o.id}
                  onToggle={() => setExpandedId(expandedId === o.id ? null : o.id)}
                  onRepeat={() => handleRepeat(o)}
                  repeatLoading={repeatLoadingId === o.id}
                />
              ))}
            </div>
          </section>
        )}

        {!loadingOrders && history.length > 0 && (
          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {UI_TEXT.orderHistory}
            </h2>
            <div className="space-y-3">
              {history.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  expanded={expandedId === o.id}
                  onToggle={() => setExpandedId(expandedId === o.id ? null : o.id)}
                  onRepeat={() => handleRepeat(o)}
                  repeatLoading={repeatLoadingId === o.id}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

function OrderCard({
  order,
  expanded,
  onToggle,
  onRepeat,
  repeatLoading,
}: {
  order: Order;
  expanded: boolean;
  onToggle: () => void;
  onRepeat: () => void;
  repeatLoading: boolean;
}) {
  const slotLabel =
    order.slot?.startTime && order.slot?.endTime
      ? `${order.slot.startTime}–${order.slot.endTime}`
      : order.slot?.name ?? "";
  const mainItems = order.items.filter((i) => ["SOUP", "MAIN", "SALAD"].includes(i.category));
  const extras = order.items.filter((i) => i.category === "EXTRA");
  const summary =
    mainItems.slice(0, 3).map((i) => `${i.name} × ${i.quantity}`).join(", ") +
    (extras.length > 0 ? ` + ${extras.length} ${UI_TEXT.extrasCount}` : "");

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-sm">
      <CardContent className="p-0">
        <button
          type="button"
          onClick={onToggle}
          className="w-full text-left p-5 hover:bg-muted/50 active:bg-muted/70 transition-colors"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-medium text-sm">{formatDeliveryDate(order.deliveryDate)}</p>
              {slotLabel && <p className="text-xs text-muted-foreground">{slotLabel}</p>}
            </div>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{summary || "—"}</p>
          <p className="mt-1 text-sm font-semibold">{Number(order.totalPrice ?? 0)} ₽</p>
        </button>

        {expanded && (
          <div className="border-t px-4 py-3 space-y-2 bg-muted/30">
            <p className="text-xs font-semibold text-muted-foreground">{UI_TEXT.orderDetails}</p>
            <ul className="text-sm space-y-1">
              {order.items.map((i, idx) => (
                <li key={`${i.dishId}-${idx}`} className="flex justify-between">
                  <span>{i.name} × {i.quantity}</span>
                  <span>{Number(i.price ?? 0) * Number(i.quantity ?? 1)} ₽</span>
                </li>
              ))}
            </ul>
            {order.address && (
              <p className="text-xs text-muted-foreground"><span className="font-medium">Адрес:</span> {order.address}</p>
            )}
            {order.comment && (
              <p className="text-xs text-muted-foreground"><span className="font-medium">Комментарий:</span> {order.comment}</p>
            )}
            <p className="text-xs text-muted-foreground">{UI_TEXT.paymentOnReceive}</p>
            {!["CANCELLED", "FAILED"].includes(order.status) && (
              <Button
                size="sm"
                onClick={(e) => { e.stopPropagation(); onRepeat(); }}
                disabled={repeatLoading}
                className="mt-2 w-full"
              >
                {repeatLoading ? "…" : UI_TEXT.repeatOrder}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
