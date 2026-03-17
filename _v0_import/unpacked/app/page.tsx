"use client"

import { useState } from "react"
import { CartProvider, useCart } from "@/components/cart-context"
import { BottomNav, type AppScreen } from "@/components/bottom-nav"
import { MenuScreen } from "@/components/screens/menu-screen"
import { CheckoutScreen } from "@/components/screens/checkout-screen"
import { OrdersScreen } from "@/components/screens/orders-screen"
import { SubscribeScreen } from "@/components/screens/subscribe-screen"
import { ProfileScreen } from "@/components/screens/profile-screen"

function AppShell() {
  const [screen, setScreen] = useState<AppScreen | "checkout">("menu")
  const { totalItems } = useCart()

  const showBottomNav = screen !== "checkout" && !(screen === "menu" && totalItems > 0)
  const activeNav: AppScreen = screen === "checkout" ? "menu" : screen

  return (
    <div className="mx-auto min-h-screen max-w-md bg-background">
      {screen === "menu" && (
        <MenuScreen onCheckout={() => setScreen("checkout")} />
      )}
      {screen === "checkout" && (
        <CheckoutScreen onBack={() => setScreen("menu")} />
      )}
      {screen === "orders" && <OrdersScreen />}
      {screen === "subscribe" && <SubscribeScreen />}
      {screen === "profile" && <ProfileScreen />}

      {showBottomNav && (
        <BottomNav
          active={activeNav}
          onNavigate={(s) => setScreen(s)}
        />
      )}
    </div>
  )
}

export default function Page() {
  return (
    <CartProvider>
      <AppShell />
    </CartProvider>
  )
}
