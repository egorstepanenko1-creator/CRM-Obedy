"use client"

import { useCart } from "@/components/cart-context"
import { ShoppingBag, ArrowRight } from "lucide-react"
import { FREE_DELIVERY_THRESHOLD } from "@/lib/menu-data"

interface StickyCartProps {
  onCheckout?: () => void
}

export function StickyCart({ onCheckout }: StickyCartProps) {
  const { totalItems, totalPrice, isLunchBoxComplete } = useCart()

  if (totalItems === 0) return null

  const deliveryProgress = Math.min((totalPrice / FREE_DELIVERY_THRESHOLD) * 100, 100)
  const isFreeDelivery = totalPrice >= FREE_DELIVERY_THRESHOLD
  const remaining = FREE_DELIVERY_THRESHOLD - totalPrice

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-md">
      {/* Free delivery bar */}
      {!isFreeDelivery && totalPrice > 0 && (
        <div className="mx-4 mb-0 rounded-t-xl bg-card border border-b-0 border-border px-4 py-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground">
              {remaining} {"RUB until free delivery"}
            </span>
            <span className="text-[11px] font-medium text-primary">{FREE_DELIVERY_THRESHOLD} {"RUB"}</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-accent">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${deliveryProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Main cart bar */}
      <div className="mx-4 mb-4 overflow-hidden rounded-2xl bg-primary shadow-lg shadow-primary/20">
        <button
          onClick={onCheckout}
          className="flex w-full items-center justify-between px-5 py-4 text-primary-foreground"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShoppingBag className="h-5 w-5" />
              <div className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary-foreground text-primary">
                <span className="text-[10px] font-bold">{totalItems}</span>
              </div>
            </div>
            <div className="flex flex-col items-start">
              <span className="text-sm font-semibold">
                {isLunchBoxComplete ? "Lunch Box Ready" : "Continue Building"}
              </span>
              <span className="text-[11px] opacity-80">
                {isLunchBoxComplete ? "Proceed to checkout" : "Add items to your lunch box"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold">{totalPrice} <span className="text-sm font-normal">{"RUB"}</span></span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>
      </div>
    </div>
  )
}
