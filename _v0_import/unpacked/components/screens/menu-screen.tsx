"use client"

import { useCart } from "@/components/cart-context"
import { MenuHeader } from "@/components/menu-header"
import { CountdownTimer } from "@/components/countdown-timer"
import { CapacityIndicator } from "@/components/capacity-indicator"
import { LunchBoxBuilder } from "@/components/lunch-box-builder"
import { CategoryTabs } from "@/components/category-tabs"
import { MenuSection } from "@/components/menu-section"
import { StickyCart } from "@/components/sticky-cart"

interface MenuScreenProps {
  onCheckout: () => void
}

export function MenuScreen({ onCheckout }: MenuScreenProps) {
  const { totalItems } = useCart()

  return (
    <div className={`px-4 pt-6 ${totalItems > 0 ? "pb-52" : "pb-28"}`}>
      {/* Header */}
      <MenuHeader />

      {/* Status bar: countdown + capacity */}
      <div className="mt-5 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <CountdownTimer />
        </div>
        <CapacityIndicator />
      </div>

      {/* Lunch Box Builder */}
      <div className="mt-5">
        <LunchBoxBuilder />
      </div>

      {/* Category tabs */}
      <div className="mt-6 sticky top-0 z-30 bg-background py-3 -mx-4 px-4">
        <CategoryTabs />
      </div>

      {/* Menu Dishes */}
      <div className="mt-2">
        <MenuSection />
      </div>

      {/* Sticky Cart */}
      <StickyCart onCheckout={onCheckout} />
    </div>
  )
}
