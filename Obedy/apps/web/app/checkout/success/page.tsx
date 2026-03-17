"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { AppShell } from "../../../components/layout/AppShell";
import { Button } from "../../../components/ui/button";
import { Card, CardContent } from "../../../components/ui/card";
import { UI_TEXT } from "../../../lib/i18n";

const LAST_ORDER_SUCCESS_KEY = "lastOrderSuccess";
const NUTRITION_STREAK_KEY = "nutrition_streak_days";
const LAST_SUCCESS_ORDER_KEY = "last_success_order_id";

type SuccessPayload = {
  orderId: string;
  deliveryDate: string;
  slotName: string;
  total: number;
  subtotal?: number;
  delivery?: number;
  orderCalories?: number;
};

function getStreakDays(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(NUTRITION_STREAK_KEY);
    if (!raw) return 1;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  } catch {
    return 1;
  }
}

function incrementStreakForOrder(orderId: string) {
  if (typeof window === "undefined" || !orderId) return;
  const last = localStorage.getItem(LAST_SUCCESS_ORDER_KEY);
  if (last === orderId) return;
  localStorage.setItem(LAST_SUCCESS_ORDER_KEY, orderId);
  const days = getStreakDays();
  localStorage.setItem(NUTRITION_STREAK_KEY, String(days + 1));
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderIdFromUrl = searchParams.get("orderId");
  const streakFromUrl = searchParams.get("streak");
  const [payload, setPayload] = useState<SuccessPayload | null>(null);
  const [streakDays, setStreakDays] = useState(streakFromUrl ? parseInt(streakFromUrl, 10) || 1 : 1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = sessionStorage.getItem(LAST_ORDER_SUCCESS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as SuccessPayload;
        if (orderIdFromUrl && parsed.orderId !== orderIdFromUrl) return;
        setPayload(parsed);
        incrementStreakForOrder(parsed.orderId);
        if (!streakFromUrl) setStreakDays(getStreakDays());
      } catch {
        // ignore
      }
    }
  }, [orderIdFromUrl, streakFromUrl]);

  const orderId = orderIdFromUrl ?? payload?.orderId ?? "—";
  const deliveryDate = payload?.deliveryDate ?? "—";
  const slotName = payload?.slotName ?? "—";
  const total = payload?.total ?? 0;
  const orderCalories = payload?.orderCalories;
  const streak = streakFromUrl ? (parseInt(streakFromUrl, 10) || 1) : streakDays;
  const motivationalMessage =
    streak >= 2
      ? `Вы заказали обед ${streak} дней подряд`
      : "Спасибо за заказ! Вы делаете выбор в пользу здорового питания.";
  const day4Gift = streak >= 4 ? "На 4-й день — морс в подарок" : null;

  return (
    <AppShell title={UI_TEXT.orderAccepted} screen="menu" backHref="/menu">
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Мы получили ваш заказ и скоро свяжемся для подтверждения.
        </p>

        <Card>
          <CardContent className="pt-6">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Номер заказа</dt>
                <dd className="font-medium">{orderId}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Время доставки</dt>
                <dd className="font-medium">{slotName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Дата</dt>
                <dd className="font-medium">{deliveryDate}</dd>
              </div>
              {orderCalories != null && orderCalories > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Ккал в заказе</dt>
                  <dd className="font-medium">{orderCalories}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Сумма</dt>
                <dd className="font-semibold">{total ? `${total} ₽` : "—"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
            {motivationalMessage}
          </p>
          {day4Gift && (
            <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              {day4Gift}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="h-11 flex-1">
            <Link href="/orders">{UI_TEXT.successOrdersCta}</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 flex-1">
            <Link href="/menu">{UI_TEXT.successMenuCta}</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <AppShell title={UI_TEXT.orderAccepted} screen="menu">
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        </AppShell>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
