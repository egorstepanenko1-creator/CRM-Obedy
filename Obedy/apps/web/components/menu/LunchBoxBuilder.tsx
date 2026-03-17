"use client";

import * as React from "react";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { UI_TEXT } from "../../lib/i18n";
import type { MenuDayUI, DishUI, CategoryKey } from "../../lib/contracts/menu";

const BOX_CATEGORIES: readonly ("SOUP" | "MAIN" | "SALAD")[] = ["SOUP", "MAIN", "SALAD"];
const CATEGORY_LABELS: Record<CategoryKey, string> = {
  SOUP: UI_TEXT.selectSoup,
  MAIN: UI_TEXT.selectMain,
  SALAD: UI_TEXT.selectSalad,
  EXTRA: "",
};

type LunchBoxBuilderProps = {
  menu: MenuDayUI;
  cart: Record<string, number>;
  onRemove: (dishId: string) => void;
  sectionRefs: { SOUP: React.RefObject<HTMLElement | null>; MAIN: React.RefObject<HTMLElement | null>; SALAD: React.RefObject<HTMLElement | null> };
};

function getChosen(menu: MenuDayUI, cart: Record<string, number>, category: CategoryKey): { dish: DishUI; qty: number } | null {
  const list = menu.categories[category] ?? [];
  for (const dish of list) {
    const qty = cart[dish.id] ?? 0;
    if (qty > 0) return { dish, qty };
  }
  return null;
}

export function LunchBoxBuilder({ menu, cart, onRemove, sectionRefs }: LunchBoxBuilderProps) {
  const count = BOX_CATEGORIES.reduce((acc, cat) => acc + (getChosen(menu, cart, cat) ? 1 : 0), 0);
  const total = BOX_CATEGORIES.reduce((acc, cat) => {
    const chosen = getChosen(menu, cart, cat);
    return acc + (chosen ? chosen.dish.price * chosen.qty : 0);
  }, 0);

  const handleScroll = (cat: "SOUP" | "MAIN" | "SALAD") => {
    const ref = sectionRefs[cat];
    ref?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Card>
      <CardContent className="p-5 space-y-2.5">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Соберите ланч-бокс</h2>
          <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {count}/3
          </span>
        </div>
        <ul className="space-y-2">
          {BOX_CATEGORIES.map((cat) => {
            const chosen = getChosen(menu, cart, cat);
            const label = CATEGORY_LABELS[cat];
            const icon = cat === "SOUP" ? "🍲" : cat === "MAIN" ? "🍽" : "🥗";
            return (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => handleScroll(cat)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-left text-sm hover:bg-muted/50 transition-colors"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-base"
                      aria-hidden
                    >
                      {icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-foreground">
                        {cat === "SOUP" ? "Суп" : cat === "MAIN" ? "Горячее" : "Салат"}
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        {chosen ? chosen.dish.name : label}
                      </div>
                    </div>
                  </div>
                  {chosen && (
                    <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      <span>{chosen.dish.price} ₽</span>
                      <span
                        className="cursor-pointer rounded-full border px-2 py-0.5 hover:bg-muted"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemove(chosen.dish.id);
                        }}
                      >
                        Убрать
                      </span>
                    </div>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {total > 0 && (
          <p className="mt-3 text-sm font-semibold">
            {UI_TEXT.lunchBoxTotal}: {total} ₽
          </p>
        )}
        {count === 3 && menu.boxPricing && (
          <Badge variant="secondary" className="mt-2">
            {UI_TEXT.boxPriceBadge}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}
