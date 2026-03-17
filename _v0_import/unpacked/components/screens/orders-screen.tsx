"use client"

import { useState } from "react"
import Image from "next/image"
import { Package, ChefHat, Truck, Check, Clock, ChevronDown, ChevronUp } from "lucide-react"

type OrderStatus = "new" | "cooking" | "ready" | "delivering" | "delivered"

interface Order {
  id: string
  date: string
  dateLabel: string
  deliverySlot: string
  status: OrderStatus
  items: { name: string; image: string; price: number }[]
  total: number
}

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: typeof Package; color: string; bgColor: string }> = {
  new: { label: "New", icon: Clock, color: "text-primary", bgColor: "bg-primary/10" },
  cooking: { label: "Cooking", icon: ChefHat, color: "text-chart-3", bgColor: "bg-chart-3/10" },
  ready: { label: "Ready", icon: Package, color: "text-chart-2", bgColor: "bg-chart-2/10" },
  delivering: { label: "Out for delivery", icon: Truck, color: "text-chart-4", bgColor: "bg-chart-4/10" },
  delivered: { label: "Delivered", icon: Check, color: "text-muted-foreground", bgColor: "bg-muted" },
}

const MOCK_ORDERS: Order[] = [
  {
    id: "ORD-1247",
    date: "2026-03-05",
    dateLabel: "Tomorrow",
    deliverySlot: "12:00 - 13:00",
    status: "new",
    items: [
      { name: "Pumpkin Cream Soup", image: "/images/soup-pumpkin.jpg", price: 180 },
      { name: "Grilled Chicken & Mash", image: "/images/hot-chicken.jpg", price: 280 },
      { name: "Caesar with Chicken", image: "/images/salad-caesar.jpg", price: 220 },
    ],
    total: 680,
  },
  {
    id: "ORD-1243",
    date: "2026-03-04",
    dateLabel: "Today",
    deliverySlot: "12:00 - 13:00",
    status: "delivering",
    items: [
      { name: "Chicken Noodle Soup", image: "/images/soup-chicken.jpg", price: 160 },
      { name: "Beef Stroganoff & Rice", image: "/images/hot-beef.jpg", price: 320 },
      { name: "Greek Salad", image: "/images/salad-greek.jpg", price: 200 },
    ],
    total: 680,
  },
  {
    id: "ORD-1238",
    date: "2026-03-03",
    dateLabel: "Yesterday",
    deliverySlot: "11:00 - 12:00",
    status: "delivered",
    items: [
      { name: "Pumpkin Cream Soup", image: "/images/soup-pumpkin.jpg", price: 180 },
      { name: "Beef Stroganoff & Rice", image: "/images/hot-beef.jpg", price: 320 },
      { name: "Caesar with Chicken", image: "/images/salad-caesar.jpg", price: 220 },
      { name: "Homemade Lemonade", image: "/images/extra-lemonade.jpg", price: 120 },
    ],
    total: 840,
  },
  {
    id: "ORD-1231",
    date: "2026-03-02",
    dateLabel: "Mon, Mar 2",
    deliverySlot: "13:00 - 14:00",
    status: "delivered",
    items: [
      { name: "Chicken Noodle Soup", image: "/images/soup-chicken.jpg", price: 160 },
      { name: "Grilled Chicken & Mash", image: "/images/hot-chicken.jpg", price: 280 },
      { name: "Greek Salad", image: "/images/salad-greek.jpg", price: 200 },
    ],
    total: 640,
  },
]

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status]
  const Icon = config.icon
  return (
    <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${config.bgColor}`}>
      <Icon className={`h-3 w-3 ${config.color}`} />
      <span className={`text-[11px] font-semibold ${config.color}`}>{config.label}</span>
    </div>
  )
}

function StatusTimeline({ status }: { status: OrderStatus }) {
  const steps: OrderStatus[] = ["new", "cooking", "ready", "delivering", "delivered"]
  const currentIdx = steps.indexOf(status)

  return (
    <div className="flex items-center gap-1 mt-3">
      {steps.map((step, idx) => {
        const config = STATUS_CONFIG[step]
        const Icon = config.icon
        const isDone = idx <= currentIdx
        const isActive = idx === currentIdx
        return (
          <div key={step} className="flex flex-1 flex-col items-center gap-1">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-all ${
                isActive
                  ? `${config.bgColor} ring-2 ring-offset-1 ring-current ${config.color}`
                  : isDone
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
            <span className={`text-[9px] ${isDone ? "text-foreground font-medium" : "text-muted-foreground"}`}>
              {config.label}
            </span>
            {idx < steps.length - 1 && (
              <div
                className={`absolute h-0.5 w-full ${isDone && idx < currentIdx ? "bg-primary" : "bg-muted"}`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function OrderCard({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(order.status !== "delivered")
  const isUpcoming = order.status !== "delivered"

  return (
    <div className={`rounded-2xl border shadow-sm overflow-hidden transition-all ${
      isUpcoming ? "bg-card border-primary/20" : "bg-card border-border"
    }`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {order.items.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-card"
                style={{ zIndex: 3 - idx }}
              >
                <Image src={item.image} alt={item.name} fill className="object-cover" sizes="36px" />
              </div>
            ))}
            {order.items.length > 3 && (
              <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-card bg-accent text-xs font-semibold text-accent-foreground">
                +{order.items.length - 3}
              </div>
            )}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-card-foreground">{order.dateLabel}</p>
            <p className="text-[11px] text-muted-foreground">{order.id} - {order.deliverySlot}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.status} />
          {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          {/* Timeline for upcoming orders */}
          {isUpcoming && <StatusTimeline status={order.status} />}

          {/* Items */}
          <div className={`flex flex-col gap-2 ${isUpcoming ? "mt-4" : ""}`}>
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                  <Image src={item.image} alt={item.name} fill className="object-cover" sizes="32px" />
                </div>
                <span className="text-sm text-card-foreground flex-1 truncate">{item.name}</span>
                <span className="text-xs font-medium text-muted-foreground shrink-0">{item.price} RUB</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-sm font-bold text-card-foreground">{order.total} RUB</span>
          </div>
        </div>
      )}
    </div>
  )
}

export function OrdersScreen() {
  const upcomingOrders = MOCK_ORDERS.filter((o) => o.status !== "delivered")
  const pastOrders = MOCK_ORDERS.filter((o) => o.status === "delivered")

  return (
    <div className="px-4 pt-6 pb-28">
      {/* Header */}
      <h1 className="text-lg font-bold text-foreground mb-6 px-1">My Orders</h1>

      {/* Upcoming */}
      {upcomingOrders.length > 0 && (
        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3 px-1">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <h2 className="text-sm font-semibold text-foreground">Upcoming</h2>
            <span className="text-xs text-muted-foreground">({upcomingOrders.length})</span>
          </div>
          <div className="flex flex-col gap-3">
            {upcomingOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      )}

      {/* Past */}
      {pastOrders.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Past Orders</h2>
          <div className="flex flex-col gap-3">
            {pastOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {MOCK_ORDERS.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent mb-4">
            <Package className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="text-sm font-semibold text-foreground mb-1">No orders yet</p>
          <p className="text-xs text-muted-foreground">Your orders will appear here</p>
        </div>
      )}
    </div>
  )
}
