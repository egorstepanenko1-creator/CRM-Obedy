"use client";

import * as React from "react";
import type { CategoryKey } from "../../lib/contracts/menu";
import { UI_TEXT } from "../../lib/i18n";

type CategoryChipsProps = {
  active: CategoryKey | null;
  available: CategoryKey[];
  onSelect: (key: CategoryKey) => void;
};

const LABELS: Record<CategoryKey, string> = {
  SOUP: UI_TEXT.categorySoup,
  MAIN: UI_TEXT.categoryMain,
  SALAD: UI_TEXT.categorySalad,
  EXTRA: UI_TEXT.categoryExtra,
};

export function CategoryChips({ active, available, onSelect }: CategoryChipsProps) {
  const handleClick = (key: CategoryKey) => {
    if (!available.includes(key)) return;
    onSelect(key);
  };

  const allKeys: CategoryKey[] = ["SOUP", "MAIN", "SALAD", "EXTRA"];

  return (
    <div data-menu-category-chips className="flex items-center gap-2 overflow-x-auto pb-1">
      {allKeys.map((key) => {
        const isAvailable = available.includes(key);
        const isActive = active === key && isAvailable;
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleClick(key)}
            disabled={!isAvailable}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              isActive
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-muted-foreground"
            } ${!isAvailable ? "opacity-40 cursor-default" : "cursor-pointer hover:bg-muted/80"}`}
          >
            {LABELS[key]}
          </button>
        );
      })}
    </div>
  );
}

