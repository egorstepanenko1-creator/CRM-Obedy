"use client"

import Image from "next/image"
import { Plus, Check } from "lucide-react"
import { useCart } from "@/components/cart-context"
import type { Dish } from "@/lib/menu-data"

interface DishCardProps {
  dish: Dish
}

export function DishCard({ dish }: DishCardProps) {
  const { addItem, lunchBox, items } = useCart()

  const isInLunchBox =
    lunchBox.soup?.id === dish.id ||
    lunchBox.hot?.id === dish.id ||
    lunchBox.salad?.id === dish.id

  const extraQuantity = items.find((item) => item.dish.id === dish.id)?.quantity || 0
  const isAdded = isInLunchBox || extraQuantity > 0

  return (
    <div className="group relative flex gap-3 rounded-2xl bg-card border border-border p-3 shadow-sm transition-all hover:shadow-md active:scale-[0.98]">
      {/* Image */}
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
        <Image
          src={dish.image}
          alt={dish.name}
          fill
          className="object-cover"
          sizes="96px"
        />
        {dish.isPopular && (
          <div className="absolute left-1 top-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
            {"Top"}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between min-w-0 py-0.5">
        <div>
          <h3 className="text-sm font-semibold text-card-foreground leading-tight line-clamp-1">
            {dish.name}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {dish.description}
          </p>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-card-foreground">{dish.price} <span className="text-xs font-normal text-muted-foreground">{"RUB"}</span></span>
            <span className="text-[10px] text-muted-foreground">{dish.weight}</span>
          </div>
          <button
            onClick={() => addItem(dish)}
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all ${
              isAdded
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-accent text-primary hover:bg-primary hover:text-primary-foreground"
            }`}
            aria-label={`Add ${dish.name} to cart`}
          >
            {isAdded ? (
              <Check className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
