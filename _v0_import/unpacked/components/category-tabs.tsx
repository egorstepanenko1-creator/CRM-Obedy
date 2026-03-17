"use client"

import { useState } from "react"
import { CATEGORY_LABELS, type DishCategory } from "@/lib/menu-data"

const CATEGORIES: DishCategory[] = ["soup", "hot", "salad", "extra"]

export function CategoryTabs() {
  const [active, setActive] = useState<DishCategory>("soup")

  const scrollTo = (category: DishCategory) => {
    setActive(category)
    const el = document.getElementById(`category-${category}`)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => scrollTo(cat)}
          className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition-all ${
            active === cat
              ? "bg-primary text-primary-foreground shadow-sm"
              : "bg-card text-muted-foreground border border-border hover:bg-accent"
          }`}
        >
          {CATEGORY_LABELS[cat]}
        </button>
      ))}
    </div>
  )
}
