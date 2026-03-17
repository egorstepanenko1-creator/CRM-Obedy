"use client"

import { useCart } from "@/components/cart-context"
import { X, Check, Soup, Flame, Salad } from "lucide-react"

const SLOTS = [
  { key: "soup" as const, label: "Soup", icon: Soup },
  { key: "hot" as const, label: "Hot Dish", icon: Flame },
  { key: "salad" as const, label: "Salad", icon: Salad },
]

export function LunchBoxBuilder() {
  const { lunchBox, removeItem, isLunchBoxComplete, lunchBoxPrice } = useCart()

  const filledCount = [lunchBox.soup, lunchBox.hot, lunchBox.salad].filter(Boolean).length

  return (
    <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-card-foreground">{"Lunch Box"}</span>
          <span className="text-xs text-muted-foreground">{filledCount}/3</span>
        </div>
        {isLunchBoxComplete && (
          <div className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1">
            <Check className="h-3 w-3 text-primary" />
            <span className="text-xs font-medium text-primary">{"Complete!"}</span>
          </div>
        )}
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5 mb-4">
        {SLOTS.map(({ key }) => (
          <div
            key={key}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              lunchBox[key] ? "bg-primary" : "bg-accent"
            }`}
          />
        ))}
      </div>

      {/* Slots */}
      <div className="flex flex-col gap-2">
        {SLOTS.map(({ key, label, icon: Icon }) => {
          const dish = lunchBox[key]
          return (
            <div
              key={key}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all ${
                dish
                  ? "bg-primary/5 border border-primary/20"
                  : "bg-accent/50 border border-transparent"
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  dish ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                {dish ? (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-card-foreground truncate">
                      {dish.name}
                    </span>
                    <span className="text-xs font-semibold text-primary ml-2 shrink-0">
                      {dish.price} {"RUB"}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">
                    {"Choose"} {label.toLowerCase()}
                  </span>
                )}
              </div>
              {dish && (
                <button
                  onClick={() => removeItem(dish.id)}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                  aria-label={`Remove ${dish.name}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {lunchBoxPrice > 0 && (
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <span className="text-xs text-muted-foreground">{"Lunch box total"}</span>
          <span className="text-sm font-bold text-card-foreground">{lunchBoxPrice} {"RUB"}</span>
        </div>
      )}
    </div>
  )
}
