"use client"

import { Users } from "lucide-react"
import { MAX_CAPACITY, CURRENT_ORDERS } from "@/lib/menu-data"

export function CapacityIndicator() {
  const remaining = MAX_CAPACITY - CURRENT_ORDERS
  const percentage = (CURRENT_ORDERS / MAX_CAPACITY) * 100
  const isLow = remaining <= 10

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-sm border border-border">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
        <Users className={`h-4 w-4 ${isLow ? "text-destructive" : "text-primary"}`} />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{"Spots left for tomorrow"}</span>
          <span className={`text-sm font-bold ${isLow ? "text-destructive" : "text-primary"}`}>
            {remaining}/{MAX_CAPACITY}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-accent">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isLow ? "bg-destructive" : "bg-primary"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  )
}
