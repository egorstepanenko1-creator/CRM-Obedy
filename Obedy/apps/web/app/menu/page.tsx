"use client";

import React, { Suspense, useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { UI_TEXT } from "../../lib/i18n";
import { DOMAIN } from "../../lib/domainConfig";
import { getCities } from "../../lib/publicApi";
import { useMenu } from "../../lib/hooks/useMenu";
import { useSlots } from "../../lib/hooks/useSlots";
import { DEFAULT_CITY_SLUG } from "../../lib/clientEnv";
import { getCompanyContext } from "../../lib/companyContext";
import { formatSlotTime, getTomorrowDate, getNowForDev } from "../../lib/format";
import { loadCart, saveCart, saveDraft, buildDraftFromMenuAndCart } from "../../lib/cart";
import { toast } from "../../hooks/use-toast";
import { LunchBoxBuilder } from "../../components/menu/LunchBoxBuilder";
import { CategoryChips } from "../../components/menu/CategoryChips";
import { CartSheet } from "../../components/menu/CartSheet";
import type { MenuDayUI, DishUI, CategoryKey } from "../../lib/contracts/menu";

let menuDuplicationWarningShown = false;

function boxCount(menu: MenuDayUI, cart: Record<string, number>): number {
  const byId = new Map<string, DishUI>();
  for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
    for (const d of menu.categories[key] ?? []) byId.set(d.id, d);
  }
  let hasSoup = false, hasMain = false, hasSalad = false;
  for (const id of Object.keys(cart)) {
    if (!cart[id]) continue;
    const d = byId.get(id);
    if (d?.category === "SOUP") hasSoup = true;
    if (d?.category === "MAIN") hasMain = true;
    if (d?.category === "SALAD") hasSalad = true;
  }
  return (hasSoup ? 1 : 0) + (hasMain ? 1 : 0) + (hasSalad ? 1 : 0);
}

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  SOUP: UI_TEXT.categorySoup,
  MAIN: UI_TEXT.categoryMain,
  SALAD: UI_TEXT.categorySalad,
  EXTRA: UI_TEXT.categoryExtra,
};

/** Countdown to ORDER_CLOSE_HOUR (21:00) local. Returns null if past close. */
function useCountdown() {
  const [text, setText] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const hour = DOMAIN.ORDER_CLOSE_HOUR;
  // В dev по умолчанию заказы открыты (для тестов); отключить: NEXT_PUBLIC_FORCE_ORDERS_OPEN=false
  const forceOpen =
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_FORCE_ORDERS_OPEN !== "false";

  useEffect(() => {
    const tick = () => {
      if (forceOpen) {
        setClosed(false);
        setText("—");
        return;
      }
      const now = getNowForDev();
      const close = new Date(now);
      close.setHours(hour, 0, 0, 0);
      if (now >= close) {
        setClosed(true);
        setText(null);
        return;
      }
      const ms = close.getTime() - now.getTime();
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setText(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
      setClosed(false);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [hour, forceOpen]);

  return { countdown: text, closed: forceOpen ? false : closed };
}

function MenuContent() {
  const router = useRouter();
  const tomorrowDate = useMemo(() => getTomorrowDate(), []);
  const [cityId, setCityId] = useState("");
  const [citiesLoaded, setCitiesLoaded] = useState(false);
  const [slotId, setSlotId] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [company, setCompany] = useState<{ name: string; slug: string; companyId: string } | null>(null);
  const soupRef = React.useRef<HTMLElement>(null);
  const mainRef = React.useRef<HTMLElement>(null);
  const saladRef = React.useRef<HTMLElement>(null);
  const extraRef = React.useRef<HTMLElement>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryKey | null>(null);
  const [dishImageErrors, setDishImageErrors] = useState<Record<string, boolean>>({});
  const [cartSheetOpen, setCartSheetOpen] = useState(false);

  const { countdown, closed } = useCountdown();
  const { data: slots, loading: slotsLoading, error: slotsError, refetch: refetchSlots } = useSlots(cityId, tomorrowDate);
  const { data: menu, loading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu(cityId, slotId, tomorrowDate);

  useEffect(() => {
    setCart(loadCart());
    try {
      setCompany(getCompanyContext());
    } catch {
      setCompany(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCities()
      .then((res) => {
        if (cancelled) return;
        setCitiesLoaded(true);
        const list = (res?.cities ?? []) as { id: string; name: string; slug?: string }[];
        if (list.length > 0) {
          const defaultCity =
            DEFAULT_CITY_SLUG &&
            list.find(
              (c) => c.slug === DEFAULT_CITY_SLUG || c.id === DEFAULT_CITY_SLUG || c.name === DEFAULT_CITY_SLUG
            );
          setCityId(defaultCity ? defaultCity.id : list[0].id);
        } else {
          setCityId("chebarkul");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCitiesLoaded(true);
          setCityId("chebarkul");
        }
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!slots.length || slotId) return;
    const forTomorrow = slots.find((s) => s.name.toLowerCase().includes("tomorrow"));
    setSlotId(forTomorrow?.id ?? slots[0].id);
  }, [slots, slotId]);

  const changeQty = useCallback(
    (dish: DishUI, delta: number) => {
      const next = { ...cart };
      const current = (next[dish.id] ?? 0) + delta;
      if (current <= 0) delete next[dish.id];
      else next[dish.id] = Math.min(99, current);
      saveCart(next);
      setCart(next);
      if (delta > 0 && menu) {
        const prevTotal = Object.values(cart).reduce((a, b) => a + b, 0);
        const nextTotal = Object.values(next).reduce((a, b) => a + b, 0);
        if (prevTotal === 0 && nextTotal >= 1) toast({ title: UI_TEXT.addedToCart });
        else if (boxCount(menu, next) === 3 && boxCount(menu, cart) !== 3) toast({ title: UI_TEXT.boxComplete });
      }
    },
    [cart, menu]
  );

  const cartSum = useMemo(() => {
    if (!menu) return 0;
    const byId = new Map<string, DishUI>();
    for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
      for (const d of menu.categories[key] ?? []) byId.set(d.id, d);
    }
    let sum = 0;
    for (const [id, qty] of Object.entries(cart)) {
      const dish = byId.get(id);
      if (dish) sum += dish.price * qty;
    }
    return sum;
  }, [menu, cart]);

  const boxProgress = useMemo(() => {
    if (!menu) return { hasSoup: false, hasMain: false, hasSalad: false, count: 0 };
    const byId = new Map<string, DishUI>();
    for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
      for (const d of menu.categories[key] ?? []) byId.set(d.id, d);
    }
    let hasSoup = false,
      hasMain = false,
      hasSalad = false;
    for (const id of Object.keys(cart)) {
      if (!cart[id]) continue;
      const d = byId.get(id);
      if (d?.category === "SOUP") hasSoup = true;
      if (d?.category === "MAIN") hasMain = true;
      if (d?.category === "SALAD") hasSalad = true;
    }
    const count = (hasSoup ? 1 : 0) + (hasMain ? 1 : 0) + (hasSalad ? 1 : 0);
    return { hasSoup, hasMain, hasSalad, count };
  }, [menu, cart]);

  const minOrderRemaining = Math.max(0, DOMAIN.MIN_ORDER_TOTAL - cartSum);
  const deliveryRemaining = Math.max(0, DOMAIN.FREE_DELIVERY_THRESHOLD - cartSum);
  const deliveryProgress =
    cartSum >= DOMAIN.FREE_DELIVERY_THRESHOLD ? 100 : (cartSum / DOMAIN.FREE_DELIVERY_THRESHOLD) * 100;
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const selectedSlot = useMemo(() => slots.find((s) => s.id === slotId), [slots, slotId]);
  const capacityRemaining = selectedSlot?.remaining ?? null;

  const goToCheckout = useCallback(() => {
    if (!menu || !cityId) return;
    const draft = buildDraftFromMenuAndCart(menu, cart, {
      companyId: company?.companyId,
      companySlug: company?.slug,
    });
    if (slotId) draft.slotId = slotId;
    saveDraft(draft);
    router.push("/checkout");
  }, [menu, cityId, cart, slotId, company, router]);

  const canCheckout = cartCount > 0 && minOrderRemaining <= 0 && !closed;

  const getDishById = useCallback(
    (m: MenuDayUI, id: string): DishUI | null => {
      for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
        const d = (m.categories[key] ?? []).find((x) => x.id === id);
        if (d) return d;
      }
      return null;
    },
    []
  );

  const handleBoxRemove = useCallback(
    (dishId: string) => {
      if (!menu) return;
      const dish = getDishById(menu, dishId);
      if (dish) changeQty(dish, -(cart[dishId] ?? 0));
    },
    [menu, cart, changeQty, getDishById]
  );

  // Dev-only guard to detect accidental duplicate menu sections / chips
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    if (typeof document === "undefined") return;
    if (menuDuplicationWarningShown) return;
    menuDuplicationWarningShown = true;
    try {
      const chips = document.querySelectorAll("[data-menu-category-chips]");
      if (chips.length > 1) {
        // eslint-disable-next-line no-console
        console.warn("Меню: обнаружено несколько навигаций категорий (CategoryChips). Проверьте /app/menu/page.tsx.");
      }
      const categories = ["SOUP", "MAIN", "SALAD", "EXTRA"] as const;
      for (const cat of categories) {
        const sections = document.querySelectorAll(`section[data-category="${cat}"]`);
        if (sections.length > 1) {
          // eslint-disable-next-line no-console
          console.warn(
            `Меню: категория ${cat} отрисована несколько раз. Проверьте разметку секций в /app/menu/page.tsx.`
          );
          break;
        }
      }
    } catch {
      // best-effort guard, не ломаем рендер
    }
  }, []);

  // Track active category while scrolling to highlight chips
  useEffect(() => {
    if (!menu) return;
    const refs: [CategoryKey, React.RefObject<HTMLElement>][] = [
      ["SOUP", soupRef],
      ["MAIN", mainRef],
      ["SALAD", saladRef],
      ["EXTRA", extraRef],
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!visible.length) return;
        const cat = visible[0].target.getAttribute("data-category") as CategoryKey | null;
        if (cat) setActiveCategory(cat);
      },
      {
        root: null,
        threshold: 0.3,
        rootMargin: "-40% 0px -50% 0px",
      }
    );
    refs.forEach(([_, ref]) => {
      if (ref.current) observer.observe(ref.current);
    });
    return () => observer.disconnect();
  }, [menu]);

  const handleCategorySelect = useCallback(
    (key: CategoryKey) => {
      setActiveCategory(key);
      const map: Record<CategoryKey, React.RefObject<HTMLElement>> = {
        SOUP: soupRef,
        MAIN: mainRef,
        SALAD: saladRef,
        EXTRA: extraRef,
      };
      const ref = map[key];
      if (ref?.current) {
        ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    []
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && !menuLoading && menu) {
      const total = (["SOUP", "MAIN", "SALAD", "EXTRA"] as const).reduce(
        (acc, key) => acc + (menu.categories[key] ?? []).length,
        0
      );
      if (total === 0) console.warn("Menu loaded with no dishes");
    }
  }, [menuLoading, menu]);

  if (!cityId && !citiesLoaded) {
    return (
      <AppShell title={UI_TEXT.menuTomorrow} screen="menu">
        <div className="flex min-h-[40vh] items-center justify-center p-4">
          <Skeleton className="h-8 w-48" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={UI_TEXT.menuTomorrow}
      screen="menu"
      headerRight={
        company ? (
          <Badge variant="secondary" className="text-xs">
            {company.name}
          </Badge>
        ) : undefined
      }
    >
      <div className={`space-y-5 ${cartCount > 0 ? "pb-40" : "pb-28"}`}>
        {/* Баннер закрытия заказов — отдельный блок на всю ширину */}
        <div
          className={`w-full rounded-lg px-4 py-2.5 text-center text-sm font-medium ${
            closed ? "bg-amber-100 text-amber-800" : "bg-primary/10 text-primary"
          }`}
          role="status"
          aria-live="polite"
        >
          {closed ? (
            UI_TEXT.ordersClosed
          ) : countdown ? (
            <>
              <span>{UI_TEXT.ordersCloseIn} </span>
              <span className="font-mono">{countdown}</span>
            </>
          ) : (
            <span className="text-muted-foreground">{UI_TEXT.ordersCloseIn}…</span>
          )}
        </div>

        {/* Блок доставки (без «Свободно мест» и слота) */}
        <Card className="border-primary/10">
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-muted-foreground">{UI_TEXT.delivery}</span>
              <span className="text-right text-muted-foreground">
                {cartSum >= DOMAIN.FREE_DELIVERY_THRESHOLD
                  ? UI_TEXT.freeDelivery
                  : `${UI_TEXT.deliveryRemaining} ${deliveryRemaining} ₽`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.min(100, deliveryProgress)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Заголовок секции выбора: Меню на завтра */}
        <h2 className="text-sm font-semibold">{UI_TEXT.menuTomorrow}</h2>

        {/* Slots error — без показа сырого message, чтобы не светить stack trace */}
        {slotsError && (
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-destructive">{UI_TEXT.slotsLoadFailed}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => refetchSlots()}>
                {UI_TEXT.retry}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Menu error */}
        {menuError && (
          <Card>
            <CardContent className="p-5">
              <p className="text-sm text-destructive">{UI_TEXT.menuLoadFailed}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => refetchMenu()}>
                {UI_TEXT.retry}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* LunchBoxBuilder — верхний конструктор бокса */}
        {menu && !menuLoading && (
          <LunchBoxBuilder
            menu={menu}
            cart={cart}
            onRemove={handleBoxRemove}
            sectionRefs={{ SOUP: soupRef, MAIN: mainRef, SALAD: saladRef }}
          />
        )}

        {/* Category navigation chips */}
        {menu && !menuLoading && (
          <CategoryChips
            active={activeCategory}
            available={(["SOUP", "MAIN", "SALAD", "EXTRA"] as const).filter(
              (key) => (menu.categories[key] ?? []).length > 0
            )}
            onSelect={handleCategorySelect}
          />
        )}

        {/* Single categories + dishes list (render once) */}
        {menu && !menuLoading && (
          <div className="space-y-8" key="menu-dish-sections">
            {(["SOUP", "MAIN", "SALAD", "EXTRA"] as const).map((key) => {
              const raw = menu.categories[key] ?? [];
              // Уникальность по id и по имени (один показ на блюдо в категории)
              const seenId = new Set<string>();
              const seenName = new Set<string>();
              const dishes = raw.filter((d) => {
                const normName = d.name.trim().toLowerCase();
                if (seenId.has(d.id) || seenName.has(normName)) return false;
                seenId.add(d.id);
                seenName.add(normName);
                return true;
              });
              if (!dishes.length) return null;
              const title = CATEGORY_LABELS[key];
              const sectionRef =
                key === "SOUP" ? soupRef : key === "MAIN" ? mainRef : key === "SALAD" ? saladRef : extraRef;
              return (
                <section
                  key={key}
                  ref={sectionRef as React.RefObject<HTMLElement>}
                  data-category={key}
                  className="scroll-mt-24"
                >
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {title}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {dishes.map((dish) => {
                      const qty = cart[dish.id] ?? 0;
                      const soldOut = !dish.isAvailable || dish.isStopped;
                      return (
                        <Card
                          key={dish.id}
                          className={`transition-shadow ${soldOut ? "opacity-60 cursor-not-allowed" : "hover:shadow-sm active:opacity-95"}`}
                        >
                          <CardContent className="p-3">
                            <div className="flex">
                              {dish.imageUrl && String(dish.imageUrl).trim() && !dishImageErrors[dish.id] ? (
                                <img
                                  src={String(dish.imageUrl).trim()}
                                  alt=""
                                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                                  onError={() =>
                                    setDishImageErrors((prev) => ({ ...prev, [dish.id]: true }))
                                  }
                                />
                              ) : (
                                <div
                                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted text-xl text-muted-foreground"
                                  aria-hidden
                                >
                                  🍽
                                </div>
                              )}
                              <div className="ml-3 flex min-w-0 flex-1 flex-col justify-between">
                                <div className="text-sm font-semibold leading-tight line-clamp-2">
                                  {dish.name}
                                </div>
                                {dish.weightDisplay && (
                                  <span className="mt-0.5 text-[11px] text-muted-foreground">
                                    {dish.weightDisplay}
                                  </span>
                                )}
                                <div className="mt-2 flex items-end justify-between gap-2">
                                  {soldOut ? (
                                    <span className="text-xs font-medium text-amber-600">
                                      {UI_TEXT.outOfStock}
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-0.5 rounded-lg border bg-muted/50 px-1">
                                      <button
                                        type="button"
                                        onClick={() => changeQty(dish, -1)}
                                        className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted active:bg-muted/80 transition-colors"
                                        aria-label="Убавить"
                                      >
                                        −
                                      </button>
                                      <span className="min-w-[1.5rem] text-center text-sm font-medium">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => changeQty(dish, 1)}
                                        className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted active:bg-muted/80 transition-colors"
                                        aria-label={UI_TEXT.addToCart}
                                      >
                                        +
                                      </button>
                                    </div>
                                  )}
                                  <span className="text-sm font-semibold">
                                    {Number(dish.price ?? 0)} ₽
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {menuLoading && (
          <div className="space-y-8">
            <div className="space-y-3">
              <Skeleton className="h-4 w-24 rounded" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </div>
            </div>
            <div className="space-y-3">
              <Skeleton className="h-4 w-20 rounded" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* F) Sticky cart bar: тап по Итого → корзина (sheet), кнопка → checkout */}
      {cartCount > 0 && (
        <>
          <div className="fixed bottom-20 left-0 right-0 z-30 px-4 pb-2">
            <div className="mx-auto max-w-[480px] rounded-xl border border-border bg-card shadow-sm px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCartSheetOpen(true)}
                  className="min-w-0 flex-1 text-left text-xs hover:opacity-90 active:opacity-80"
                >
                  <div className="text-sm font-semibold">
                    {UI_TEXT.total}: {cartSum} ₽
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {cartSum >= DOMAIN.FREE_DELIVERY_THRESHOLD
                      ? UI_TEXT.freeDelivery
                      : `${UI_TEXT.deliveryRemaining} ${deliveryRemaining} ₽`}
                    {minOrderRemaining > 0 && (
                      <>
                        {" "}
                        · {UI_TEXT.addMoreFor} {minOrderRemaining} ₽
                      </>
                    )}
                  </div>
                </button>
                <Button
                  size="sm"
                  onClick={goToCheckout}
                  disabled={!canCheckout}
                  className="h-9 shrink-0 rounded-lg px-4 text-sm font-medium"
                >
                  {UI_TEXT.goToCheckout}
                </Button>
              </div>
            </div>
          </div>
          <CartSheet
            open={cartSheetOpen}
            onClose={() => setCartSheetOpen(false)}
            cart={cart}
            menu={menu ?? null}
            cartSum={cartSum}
            onQtyChange={changeQty}
            onGoToCheckout={goToCheckout}
            freeDeliveryRemaining={deliveryRemaining}
            minOrderRemaining={minOrderRemaining}
          />
        </>
      )}
    </AppShell>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <AppShell title={UI_TEXT.menuTomorrow} screen="menu">
          <div className="flex min-h-[40vh] items-center justify-center p-4">
            <Skeleton className="h-8 w-48" />
          </div>
        </AppShell>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
