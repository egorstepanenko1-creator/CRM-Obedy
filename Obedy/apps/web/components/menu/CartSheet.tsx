"use client";

import React from "react";
import { Button } from "../ui/button";
import { UI_TEXT } from "../../lib/i18n";
import { DOMAIN } from "../../lib/domainConfig";
import type { MenuDayUI, DishUI } from "../../lib/contracts/menu";

type CartSheetProps = {
  open: boolean;
  onClose: () => void;
  cart: Record<string, number>;
  menu: MenuDayUI | null;
  cartSum: number;
  onQtyChange: (dish: DishUI, delta: number) => void;
  onGoToCheckout: () => void;
  freeDeliveryRemaining: number;
  minOrderRemaining: number;
};

export function CartSheet({
  open,
  onClose,
  cart,
  menu,
  cartSum,
  onQtyChange,
  onGoToCheckout,
  freeDeliveryRemaining,
  minOrderRemaining,
}: CartSheetProps) {
  if (!open) return null;

  const byId = new Map<string, DishUI>();
  if (menu) {
    for (const key of ["SOUP", "MAIN", "SALAD", "EXTRA"] as const) {
      for (const d of menu.categories[key] ?? []) byId.set(d.id, d);
    }
  }

  const items = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ dish: byId.get(id)!, qty }))
    .filter((x) => x.dish);

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50"
        aria-hidden
        onClick={onClose}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card shadow-lg"
        role="dialog"
        aria-label="Корзина"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <h2 className="text-sm font-semibold">{UI_TEXT.total}: {cartSum} ₽</h2>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {UI_TEXT.close}
          </Button>
        </div>
        <div className="p-4 space-y-3">
          {items.map(({ dish, qty }) => (
            <div
              key={dish.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{dish.name}</p>
                <p className="text-xs text-muted-foreground">{dish.price} ₽ × {qty}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onQtyChange(dish, -1)}
                  className="flex h-8 w-8 items-center justify-center rounded-md border bg-background hover:bg-muted text-sm font-medium"
                  aria-label="Убавить"
                >
                  −
                </button>
                <span className="min-w-[1.5rem] text-center text-sm font-medium">{qty}</span>
                <button
                  type="button"
                  onClick={() => onQtyChange(dish, 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-md border bg-background hover:bg-muted text-sm font-medium"
                  aria-label="Добавить"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-border p-4 space-y-2">
          <p className="text-xs text-muted-foreground">
            {cartSum >= DOMAIN.FREE_DELIVERY_THRESHOLD
              ? UI_TEXT.freeDelivery
              : `${UI_TEXT.deliveryRemaining} ${freeDeliveryRemaining} ₽`}
          </p>
          {minOrderRemaining > 0 && (
            <p className="text-xs text-amber-600">{UI_TEXT.addMoreFor} {minOrderRemaining} ₽</p>
          )}
          <Button
            className="w-full h-11"
            onClick={() => {
              onClose();
              onGoToCheckout();
            }}
          >
            {UI_TEXT.goToCheckout}
          </Button>
        </div>
      </div>
    </>
  );
}
