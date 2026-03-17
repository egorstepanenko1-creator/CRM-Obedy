"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import type { Dish, CartItem, LunchBox, DishCategory } from "@/lib/menu-data"

interface CartContextType {
  items: CartItem[]
  lunchBox: LunchBox
  addItem: (dish: Dish) => void
  removeItem: (dishId: string) => void
  setLunchBoxSlot: (category: DishCategory, dish: Dish | null) => void
  clearCart: () => void
  totalPrice: number
  totalItems: number
  isLunchBoxComplete: boolean
  lunchBoxPrice: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [lunchBox, setLunchBox] = useState<LunchBox>({
    soup: null,
    hot: null,
    salad: null,
  })

  const addItem = useCallback((dish: Dish) => {
    if (dish.category === "soup" || dish.category === "hot" || dish.category === "salad") {
      setLunchBox((prev) => ({
        ...prev,
        [dish.category]: dish,
      }))
    } else {
      setItems((prev) => {
        const existing = prev.find((item) => item.dish.id === dish.id)
        if (existing) {
          return prev.map((item) =>
            item.dish.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        }
        return [...prev, { dish, quantity: 1 }]
      })
    }
  }, [])

  const removeItem = useCallback((dishId: string) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.dish.id === dishId)
      if (existing && existing.quantity > 1) {
        return prev.map((item) =>
          item.dish.id === dishId ? { ...item, quantity: item.quantity - 1 } : item
        )
      }
      return prev.filter((item) => item.dish.id !== dishId)
    })
    setLunchBox((prev) => {
      const newBox = { ...prev }
      if (prev.soup?.id === dishId) newBox.soup = null
      if (prev.hot?.id === dishId) newBox.hot = null
      if (prev.salad?.id === dishId) newBox.salad = null
      return newBox
    })
  }, [])

  const setLunchBoxSlot = useCallback((category: DishCategory, dish: Dish | null) => {
    if (category === "soup" || category === "hot" || category === "salad") {
      setLunchBox((prev) => ({ ...prev, [category]: dish }))
    }
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setLunchBox({ soup: null, hot: null, salad: null })
  }, [])

  const lunchBoxPrice =
    (lunchBox.soup?.price || 0) + (lunchBox.hot?.price || 0) + (lunchBox.salad?.price || 0)

  const extrasPrice = items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0)

  const totalPrice = lunchBoxPrice + extrasPrice

  const totalItems =
    (lunchBox.soup ? 1 : 0) +
    (lunchBox.hot ? 1 : 0) +
    (lunchBox.salad ? 1 : 0) +
    items.reduce((sum, item) => sum + item.quantity, 0)

  const isLunchBoxComplete = !!(lunchBox.soup && lunchBox.hot && lunchBox.salad)

  return (
    <CartContext.Provider
      value={{
        items,
        lunchBox,
        addItem,
        removeItem,
        setLunchBoxSlot,
        clearCart,
        totalPrice,
        totalItems,
        isLunchBoxComplete,
        lunchBoxPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
