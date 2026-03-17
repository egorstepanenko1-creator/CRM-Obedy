"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { Input } from "../../components/ui/input";
import { PhoneInputRU, normalizePhoneRU } from "../../components/forms/PhoneInputRU";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { UI_TEXT } from "../../lib/i18n";
import { DOMAIN } from "../../lib/domainConfig";
import { DELIVERY_BASE_RUB, FREE_DELIVERY_THRESHOLD_RUB } from "../../lib/delivery";
import { createOrder, getMe, getMenuUI, getCities, getSlotsUI } from "../../lib/publicApi";
import { PublicApiError } from "../../lib/publicApi";
import { useSlots } from "../../lib/hooks/useSlots";
import { getCompanyContext } from "../../lib/companyContext";
import { toast } from "../../hooks/use-toast";
import {
  loadDraft,
  loadCart,
  saveDraft,
  clearDraft,
  clearCart,
  updateDraftSlot,
  PROFILE_DRAFT_KEY,
  RECENT_ADDRESSES_KEY,
  MAX_RECENT_ADDRESSES,
  type CheckoutDraft,
  type DraftItem,
} from "../../lib/cart";
import { getTomorrowDate, formatRuble, formatSlotTime, getNowForDev } from "../../lib/format";
import type { CreateOrderBody } from "../../lib/contracts/orders";
import type { CategoryKey } from "../../lib/contracts/menu";

function saveRecentAddress(addr: string) {
  if (typeof window === "undefined" || !addr.trim()) return;
  try {
    const raw = window.localStorage.getItem(RECENT_ADDRESSES_KEY);
    const prev: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [addr.trim(), ...prev.filter((a) => a !== addr.trim())].slice(0, MAX_RECENT_ADDRESSES);
    window.localStorage.setItem(RECENT_ADDRESSES_KEY, JSON.stringify(next));
  } catch {
    //
  }
}

/** Orders closed after ORDER_CLOSE_HOUR (21:00) local. Dev: NEXT_PUBLIC_FORCE_ORDERS_OPEN=true отключает. */
function useOrdersClosed() {
  const [closed, setClosed] = useState(false);
  // В dev по умолчанию заказы открыты (для тестов); отключить: NEXT_PUBLIC_FORCE_ORDERS_OPEN=false
  const forceOpen =
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_FORCE_ORDERS_OPEN !== "false";

  useEffect(() => {
    if (forceOpen) {
      setClosed(false);
      return () => {};
    }
    const check = () => {
      const now = getNowForDev();
      const close = new Date(now);
      close.setHours(DOMAIN.ORDER_CLOSE_HOUR, 0, 0, 0);
      setClosed(now >= close);
    };
    check();
    const id = setInterval(check, 10000);
    return () => clearInterval(id);
  }, [forceOpen]);
  return forceOpen ? false : closed;
}

function getErrorMessage(err: unknown): string {
  if (!(err instanceof PublicApiError)) return "Не удалось оформить заказ. Попробуйте ещё раз.";
  const code = err.apiCode ?? (err as { code?: string }).code;
  switch (code) {
    case "SLOT_FULL":
      return UI_TEXT.slotFull;
    case "SLOT_FROZEN":
      return UI_TEXT.slotFrozen;
    case "MENU_NOT_FOUND":
    case "MENU_NOT_PUBLISHED":
      return UI_TEXT.menuUnavailable;
    case "MIN_ORDER_NOT_MET":
      return err.message;
    case "DISH_NOT_AVAILABLE":
    case "DISH_STOPPED":
    case "BOX_PRICING_ERROR":
      return UI_TEXT.someDishesUnavailable;
    case "UNAUTHORIZED":
    case "VALIDATION_ERROR":
      return err.message || UI_TEXT.loginToOrder;
    default:
      return err.message || "Не удалось оформить заказ. Попробуйте ещё раз.";
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const ordersClosed = useOrdersClosed();
  const [draft, setDraft] = useState<CheckoutDraft | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [comment, setComment] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [company, setCompany] = useState<{ name: string; companyId: string; billingModel: string } | null>(null);
  const [recentAddresses, setRecentAddresses] = useState<string[]>([]);
  const [sbpModalOpen, setSbpModalOpen] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hideName, setHideName] = useState(false);
  const [defaultAddressFromProfile, setDefaultAddressFromProfile] = useState("");

  const deliveryDate = draft?.date ?? getTomorrowDate();
  const { data: slots, loading: slotsLoading, error: slotsError, refetch: refetchSlots } = useSlots(draft?.cityId ?? "", deliveryDate);

  useEffect(() => {
    const d = loadDraft();
    if (d) {
      setDraft(d);
      if (d.slotId) setSelectedSlotId(d.slotId);
    }
    setRestoring(false);
    try {
      const ctx = getCompanyContext();
      if (ctx) setCompany({ name: ctx.name, companyId: ctx.companyId, billingModel: ctx.billingModel });
    } catch {
      //
    }
    try {
      const raw = window.localStorage.getItem(RECENT_ADDRESSES_KEY);
      if (raw) setRecentAddresses(JSON.parse(raw) as string[]);
    } catch {
      //
    }
  }, []);

  useEffect(() => {
    if (!draft || profileLoaded) return;
    const profileRaw = typeof window !== "undefined" ? window.localStorage.getItem(PROFILE_DRAFT_KEY) : null;
    if (profileRaw) {
      try {
        const p = JSON.parse(profileRaw) as { name?: string; address?: string };
        if (p.name) setName(p.name);
        if (p.address) setAddress(p.address);
      } catch {
        //
      }
    }
    getMe()
      .then((me) => {
        if (me?.profile?.name) {
          setName(me.profile.name);
          setHideName(true);
        }
        if (me?.profile?.defaultAddress) {
          const def = me.profile.defaultAddress ?? "";
          setAddress(def);
          setDefaultAddressFromProfile(def);
        }
        if (me?.user?.phone) setPhone(normalizePhoneRU(me.user.phone));
      })
      .catch(() => {})
      .finally(() => setProfileLoaded(true));
  }, [draft, profileLoaded]);

  useEffect(() => {
    if (!slots.length || selectedSlotId) return;
    const first = slots[0];
    if (first) setSelectedSlotId(first.id);
  }, [slots, selectedSlotId]);

  const tryRestoreFromCart = useCallback(async () => {
    const cart = loadCart();
    const entries = Object.entries(cart).filter(([, q]) => q > 0);
    if (!entries.length) return;
    const citiesRes = await getCities();
    const list = citiesRes?.cities as { id: string; name: string }[] | undefined;
    if (!list?.length) return;
    const cityId = list[0].id;
    const date = getTomorrowDate();
    const slotsData = await getSlotsUI(cityId, date);
    const slotId = slotsData.find((s) => s.name.toLowerCase().includes("tomorrow"))?.id ?? slotsData[0]?.id;
    if (!slotId) return;
    const menu = await getMenuUI(cityId, slotId, date);
    if (!menu) return;
    const byId = new Map<string, { name: string; price: number; category: CategoryKey }>();
    for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
      for (const d of menu.categories[key] ?? []) byId.set(d.id, { name: d.name, price: d.price, category: d.category });
    }
    const items: DraftItem[] = [];
    for (const [dishId, qty] of entries) {
      const info = byId.get(dishId);
      if (info) items.push({ dishId, name: info.name, category: info.category, price: info.price, quantity: qty });
    }
    if (!items.length) return;
    const newDraft: CheckoutDraft = { cityId, date, slotId, items };
    saveDraft(newDraft);
    setDraft(newDraft);
    setSelectedSlotId(slotId);
  }, []);

  useEffect(() => {
    if (restoring && !draft) {
      tryRestoreFromCart().finally(() => setRestoring(false));
    }
  }, [restoring, draft, tryRestoreFromCart]);

  const selectedSlot = useMemo(() => slots.find((s) => s.id === selectedSlotId), [slots, selectedSlotId]);

  /** Слоты без дубликатов по времени (12:00–15:00 показываем один раз). */
  const uniqueSlots = useMemo(() => {
    const list = slots ?? [];
    const seen = new Set<string>();
    return list.filter((s) => {
      const key = `${s.startTime ?? ""}-${s.endTime ?? ""}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [slots]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && !slotsLoading && (slots ?? []).length === 0 && (draft?.cityId ?? "").trim() !== "") {
      console.warn("Checkout: no slots returned from API");
    }
  }, [slotsLoading, slots, draft?.cityId]);

  useEffect(() => {
    if (!selectedSlotId || uniqueSlots.some((s) => s.id === selectedSlotId)) return;
    const selected = slots.find((s) => s.id === selectedSlotId);
    if (!selected) return;
    const key = `${selected.startTime ?? ""}-${selected.endTime ?? ""}`;
    const canonical = uniqueSlots.find((s) => `${s.startTime ?? ""}-${s.endTime ?? ""}` === key);
    if (canonical) setSelectedSlotId(canonical.id);
  }, [slots, uniqueSlots, selectedSlotId]);

  const totals = useMemo(() => {
    if (!draft) return { sum: 0, delivery: DELIVERY_BASE_RUB, total: DELIVERY_BASE_RUB };
    const sum = (draft.items ?? []).reduce((acc, i) => acc + (i.price || 0) * (i.quantity || 1), 0);
    const modifier = selectedSlot?.priceModifier ?? 0;
    const delivery =
      sum >= FREE_DELIVERY_THRESHOLD_RUB ? 0 : Math.max(0, DELIVERY_BASE_RUB + modifier);
    return { sum, delivery, total: sum + delivery };
  }, [draft, selectedSlot]);

  const boxApplied =
    draft?.items.some((i) => i.category === "SOUP") &&
    draft?.items.some((i) => i.category === "MAIN") &&
    draft?.items.some((i) => i.category === "SALAD");

  const minGap = Math.max(0, DOMAIN.MIN_ORDER_TOTAL - totals.sum);
  const hasProfileNamePhone = profileLoaded && name.trim().length > 0 && phone.replace(/\D/g, "").length >= 11;
  const canSubmit =
    draft &&
    draft.items.length > 0 &&
    selectedSlotId &&
    (name.trim().length > 0 || hasProfileNamePhone) &&
    (phone.replace(/\D/g, "").length >= 11 || hasProfileNamePhone) &&
    address.trim().length >= 3 &&
    minGap <= 0 &&
    !ordersClosed &&
    !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !draft) return;
    setError(null);
    setShowValidation(true);
    if (!selectedSlotId) {
      setError(UI_TEXT.selectSlot);
      return;
    }
    if (!name.trim()) {
      setError(UI_TEXT.enterName);
      return;
    }
    if (phone.replace(/\D/g, "").length < 11) {
      setError(UI_TEXT.enterPhone);
      return;
    }
    if (address.trim().length < 3) {
      setError(UI_TEXT.enterAddress);
      return;
    }
    if (minGap > 0) {
      setError(`Минимальная сумма заказа — ${formatRuble(DOMAIN.MIN_ORDER_TOTAL)}.`);
      return;
    }
    setSubmitting(true);
    const applyBoxPricing = boxApplied;
    const body: CreateOrderBody = {
      cityId: draft.cityId,
      slotId: selectedSlotId,
      deliveryDate: draft.date,
      customerName: name.trim(),
      phone: normalizePhoneRU(phone),
      address: address.trim(),
      comment: comment.trim() || undefined,
      items: (draft.items ?? []).map((i) => ({ dishId: i.dishId, qty: i.quantity })),
      applyBoxPricing,
    };
    if (draft.companyId) body.companyId = draft.companyId;
    if (draft.companySlug && !draft.companyId) body.companySlug = draft.companySlug;
    try {
      const result = await createOrder(body);
      if (typeof window !== "undefined") {
        clearDraft();
        clearCart();
        window.localStorage.setItem(PROFILE_DRAFT_KEY, JSON.stringify({ name: name.trim(), address: address.trim() }));
        saveRecentAddress(address.trim());
        const slotName = selectedSlot
          ? [selectedSlot.startTime, selectedSlot.endTime].filter(Boolean).join("-") || selectedSlot.name
          : "";
        sessionStorage.setItem(
          "lastOrderSuccess",
          JSON.stringify({
            orderId: result.orderId,
            deliveryDate: draft.date,
            slotName: slotName || "",
            total: totals.total,
            subtotal: totals.sum,
            delivery: totals.delivery,
          })
        );
      }
      toast({ title: UI_TEXT.orderSuccess });
      router.push("/checkout/success");
    } catch (err) {
      if (err instanceof PublicApiError) {
        const msg = getErrorMessage(err);
        setError(msg);
        toast({ title: msg });
      } else {
        setError(UI_TEXT.serverError);
        toast({ title: UI_TEXT.serverError });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (restoring && !draft) {
    return (
      <AppShell title={UI_TEXT.checkout} screen="menu" backHref="/menu">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Загрузка…</p>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (!draft) {
    return (
      <AppShell title={UI_TEXT.checkout} screen="menu" backHref="/menu">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">{UI_TEXT.emptyCart}. Сначала выберите блюда в меню.</p>
            <Button asChild className="mt-4">
              <Link href="/menu">{UI_TEXT.goToMenu}</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title={UI_TEXT.checkout} screen="menu" backHref="/menu">
      <form onSubmit={handleSubmit} className="space-y-6 pb-28">
        {company && (
          <p className="text-sm text-muted-foreground">{company.name}</p>
        )}

        {/* 1) Состав заказа */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{UI_TEXT.orderSummary}</h2>
              <Link href="/menu" className="text-sm text-primary underline">
                {UI_TEXT.changeOrder}
              </Link>
            </div>
            <ul className="mt-3 space-y-2">
              {(draft.items ?? []).map((i, idx) => (
                <li key={`${i.dishId}-${idx}`} className="flex justify-between text-sm">
                  <span>{i.name || `Блюдо #${i.dishId.slice(0, 8)}`} × {i.quantity}</span>
                  <span className="font-medium">{formatRuble((i.price || 0) * (i.quantity || 1))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between text-sm font-semibold">
              <span>{UI_TEXT.sum}</span>
              <span>{formatRuble(totals.sum)}</span>
            </div>
            {boxApplied && (
              <p className="mt-1 text-xs text-primary">{UI_TEXT.boxDayBadge}</p>
            )}
            {minGap > 0 && (
              <p className="mt-1 text-xs text-amber-600">
                {UI_TEXT.addMoreFor} {minGap} ₽
              </p>
            )}
          </CardContent>
        </Card>

        {/* 2) Слот доставки */}
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-3 text-sm font-semibold">{UI_TEXT.deliverySlot}</h2>
            {slotsError ? (
              <div className="space-y-2">
                <p className="text-sm text-destructive">{UI_TEXT.slotsLoadFailed}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => refetchSlots()}>
                  {UI_TEXT.retry}
                </Button>
              </div>
            ) : slotsLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : !uniqueSlots || uniqueSlots.length === 0 ? (
              <div className="space-y-2 py-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Нет доступных слотов доставки.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => refetchSlots()}>
                  {UI_TEXT.retry}
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {uniqueSlots.map((s) => {
                  const label = formatSlotTime(s.startTime, s.endTime, s.name);
                  const mod = s.priceModifier ?? 0;
                  const disabled = s.remaining !== null && s.remaining <= 0;
                  const selected = selectedSlotId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        if (disabled) return;
                        setSelectedSlotId(s.id);
                        if (draft) setDraft(updateDraftSlot(draft, s.id));
                      }}
                      disabled={disabled}
                      className={`relative flex w-full flex-col justify-between rounded-lg border px-4 py-4 text-left transition duration-150 active:scale-[0.99] ${
                        selected
                          ? "ring-2 ring-primary ring-offset-2 bg-primary/5 border-primary"
                          : "border-border bg-card hover:bg-muted"
                      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                      aria-pressed={selected}
                      aria-label={label + (disabled ? " Нет мест" : "") + (mod > 0 ? ` +${formatRuble(mod)}` : "")}
                    >
                      <span className="text-base font-medium">{label}</span>
                      <span className="flex justify-end text-sm">
                        {disabled ? (
                          <span className="text-amber-600 font-medium">Нет мест</span>
                        ) : mod > 0 ? (
                          <span className="text-muted-foreground">+{formatRuble(mod)}</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {showValidation && !selectedSlotId && uniqueSlots.length > 0 && (
              <p className="mt-2 text-xs text-destructive">{UI_TEXT.selectSlot}</p>
            )}
          </CardContent>
        </Card>

        {/* 3) Адрес */}
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-2 text-sm font-semibold">{UI_TEXT.address}</h2>
            {(() => {
              const suggested = [
                ...(defaultAddressFromProfile.trim() ? [defaultAddressFromProfile.trim()] : []),
                ...recentAddresses,
              ].filter((v, i, a) => a.indexOf(v) === i);
              return suggested.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {suggested.slice(0, 5).map((addr) => (
                  <button
                    key={addr}
                    type="button"
                    onClick={() => setAddress(addr)}
                    className="rounded-lg border bg-muted/50 px-2 py-1 text-xs hover:bg-muted"
                  >
                    {addr.length > 35 ? addr.slice(0, 35) + "…" : addr}
                  </button>
                ))}
              </div>
              ) : null;
            })()}
            <Input
              type="text"
              value={address}
              onChange={(e) => { setAddress(e.target.value); setError(null); }}
              placeholder={UI_TEXT.addressPlaceholder}
              className={showValidation && address.trim().length < 3 ? "border-destructive" : ""}
            />
          </CardContent>
        </Card>

        {/* 4) Комментарий */}
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-2 text-sm font-semibold">{UI_TEXT.commentOptional}</h2>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              rows={3}
            />
          </CardContent>
        </Card>

        {/* Имя и телефон: для зарегистрированных — только отображение, для остальных — ввод */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            {hasProfileNamePhone ? (
              <p className="text-sm text-muted-foreground">
                {name.trim()}, {phone}
              </p>
            ) : (
              <>
                {!hideName && (
                  <div>
                    <label className="mb-1 block text-sm font-medium">{UI_TEXT.nameLabel}</label>
                    <Input
                      value={name}
                      onChange={(e) => { setName(e.target.value); setError(null); }}
                      className={showValidation && !name.trim() ? "border-destructive" : ""}
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-sm font-medium">{UI_TEXT.phoneLabel}</label>
                  <PhoneInputRU
                    value={phone}
                    onChange={(norm) => { setPhone(norm); setError(null); }}
                    className={showValidation && phone.replace(/\D/g, "").length < 11 ? "border-destructive" : ""}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* 5) Оплата */}
        <Card>
          <CardContent className="p-5">
            <h2 className="mb-3 text-sm font-semibold">{UI_TEXT.payment}</h2>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 hover:bg-muted/50">
              <input type="radio" name="payment" defaultChecked readOnly className="h-4 w-4" />
              <span className="text-sm font-medium">{UI_TEXT.paymentCash}</span>
            </label>
            <label className="mt-2 flex cursor-pointer items-start gap-3 rounded-xl border p-3 opacity-80">
              <input type="radio" name="payment" disabled className="h-4 w-4" />
              <div>
                <span className="text-sm font-medium">{UI_TEXT.paymentSbp}</span>
                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                  {UI_TEXT.paymentSbpSoon}
                </span>
                <button
                  type="button"
                  onClick={() => setSbpModalOpen(true)}
                  className="ml-2 text-sm text-primary underline"
                >
                  Подробнее
                </button>
              </div>
            </label>
          </CardContent>
        </Card>

        {/* Итого */}
        <Card>
          <CardContent className="p-5">
            <div className="flex justify-between text-sm">
              <span>{UI_TEXT.itemsTotal}</span>
              <span>{formatRuble(totals.sum)}</span>
            </div>
            {totals.delivery > 0 && (
              <div className="mt-1 flex justify-between text-sm">
                <span>{UI_TEXT.delivery}</span>
                <span>{formatRuble(totals.delivery)}</span>
              </div>
            )}
            <div className="mt-2 flex justify-between text-base font-semibold">
              <span>{UI_TEXT.total}</span>
              <span>{formatRuble(totals.total)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{UI_TEXT.payOnReceive}</p>
          </CardContent>
        </Card>

        {error && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
            {error}
          </div>
        )}

        {ordersClosed && (
          <p className="text-sm text-amber-600">{UI_TEXT.ordersClosed}</p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          className="fixed bottom-20 left-4 right-4 z-30 h-11 w-[calc(100%-2rem)] max-w-[480px] mx-auto rounded-lg font-medium disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? UI_TEXT.submitting : UI_TEXT.placeOrder}
        </Button>
      </form>

      <Dialog open={sbpModalOpen} onOpenChange={setSbpModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{UI_TEXT.sbpModalTitle}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{UI_TEXT.sbpModalText}</p>
          <Button onClick={() => setSbpModalOpen(false)}>{UI_TEXT.ok}</Button>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
