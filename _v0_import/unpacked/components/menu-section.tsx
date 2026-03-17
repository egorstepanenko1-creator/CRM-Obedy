"use client"

import { DishCard } from "@/components/dish-card"
import { TOMORROW_MENU, CATEGORY_LABELS, type DishCategory } from "@/lib/menu-data"
import { Soup, Flame, Salad, Coffee } from "lucide-react"

const CATEGORY_ICONS: Record<DishCategory, typeof Soup> = {
  soup: Soup,
  hot: Flame,
  salad: Salad,
  extra: Coffee,
}

const CATEGORIES: DishCategory[] = ["soup", "hot", "salad", "extra"]

export function MenuSection() {
  return (
    <div className="flex flex-col gap-6">
      {CATEGORIES.map((category) => {
        const dishes = TOMORROW_MENU.filter((d) => d.category === category)
        if (dishes.length === 0) return null
        const Icon = CATEGORY_ICONS[category]
        return (
          <section key={category} id={`category-${category}`}>
            <div className="flex items-center gap-2 mb-3 px-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="h-3.5 w-3.5 text-primary" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                {CATEGORY_LABELS[category]}
              </h2>
              <span className="text-xs text-muted-foreground">({dishes.length})</span>
            </div>
            <div className="flex flex-col gap-3">
              {dishes.map((dish) => (
                <DishCard key={dish.id} dish={dish} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
