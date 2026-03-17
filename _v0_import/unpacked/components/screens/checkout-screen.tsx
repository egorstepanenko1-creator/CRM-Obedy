"use client"

import { useState } from "react"
import Image from "next/image"
import { useCart } from "@/components/cart-context"
import {
  ArrowLeft,
  Soup,
  Flame,
  Salad,
  MapPin,
  Clock,
  CreditCard,
  MessageSquare,
  ChevronRight,
  Check,
  ShieldCheck,
} from "lucide-react"

const DELIVERY_SLOTS = [
  { id: "11-12", label: "11:00 - 12:00", available: true },
  { id: "12-13", label: "12:00 - 13:00", available: true },
  { id: "13-14", label: "13:00 - 14:00", available: true },
]

const PAYMENT_METHODS = [
  { id: "card", label: "Bank Card", sublabel: "**** 4521" },
  { id: "cash", label: "Cash", sublabel: "Pay on delivery" },
]

interface CheckoutScreenProps {
  onBack: () => void
}

export function CheckoutScreen({ onBack }: CheckoutScreenProps) {
  const { lunchBox, items, totalPrice, isLunchBoxComplete, lunchBoxPrice } = useCart()
  const [selectedSlot, setSelectedSlot] = useState("12-13")
  const [selectedPayment, setSelectedPayment] = useState("card")
  const [address, setAddress] = useState("")
  const [comment, setComment] = useState("")
  const [orderPlaced, setOrderPlaced] = useState(false)

  const extrasPrice = items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0)
  const deliveryFee = totalPrice >= 500 ? 0 : 99
  const finalTotal = totalPrice + deliveryFee

  if (orderPlaced) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-8 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-6">
          <Check className="h-10 w-10 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">Order Placed!</h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          Your lunch will be delivered tomorrow between {DELIVERY_SLOTS.find(s => s.id === selectedSlot)?.label}. We will notify you when it is being prepared.
        </p>
        <button
          onClick={onBack}
          className="w-full rounded-2xl bg-primary py-4 text-sm font-semibold text-primary-foreground shadow-md"
        >
          Back to Menu
        </button>
      </div>
    )
  }

  return (
    <div className="px-4 pt-6 pb-36">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Back to menu"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Checkout</h1>
      </div>

      {/* Lunch Box Summary */}
      {isLunchBoxComplete && (
        <section className="mb-5">
          <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Lunch Box</h2>
          <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
            <div className="flex flex-col gap-3">
              {lunchBox.soup && (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Soup className="h-4 w-4 text-primary" />
                  </div>
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <Image src={lunchBox.soup.image} alt={lunchBox.soup.name} fill className="object-cover" sizes="40px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">{lunchBox.soup.name}</p>
                    <p className="text-xs text-muted-foreground">{lunchBox.soup.weight}</p>
                  </div>
                  <span className="text-sm font-semibold text-card-foreground shrink-0">{lunchBox.soup.price} RUB</span>
                </div>
              )}
              {lunchBox.hot && (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Flame className="h-4 w-4 text-primary" />
                  </div>
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <Image src={lunchBox.hot.image} alt={lunchBox.hot.name} fill className="object-cover" sizes="40px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">{lunchBox.hot.name}</p>
                    <p className="text-xs text-muted-foreground">{lunchBox.hot.weight}</p>
                  </div>
                  <span className="text-sm font-semibold text-card-foreground shrink-0">{lunchBox.hot.price} RUB</span>
                </div>
              )}
              {lunchBox.salad && (
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Salad className="h-4 w-4 text-primary" />
                  </div>
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <Image src={lunchBox.salad.image} alt={lunchBox.salad.name} fill className="object-cover" sizes="40px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">{lunchBox.salad.name}</p>
                    <p className="text-xs text-muted-foreground">{lunchBox.salad.weight}</p>
                  </div>
                  <span className="text-sm font-semibold text-card-foreground shrink-0">{lunchBox.salad.price} RUB</span>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">Lunch box subtotal</span>
              <span className="text-sm font-bold text-card-foreground">{lunchBoxPrice} RUB</span>
            </div>
          </div>
        </section>
      )}

      {/* Extras */}
      {items.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Extras</h2>
          <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
            <div className="flex flex-col gap-3">
              {items.map((item) => (
                <div key={item.dish.id} className="flex items-center gap-3">
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <Image src={item.dish.image} alt={item.dish.name} fill className="object-cover" sizes="40px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-card-foreground truncate">{item.dish.name}</p>
                    <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold text-card-foreground shrink-0">
                    {item.dish.price * item.quantity} RUB
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">Extras subtotal</span>
              <span className="text-sm font-bold text-card-foreground">{extrasPrice} RUB</span>
            </div>
          </div>
        </section>
      )}

      {/* Delivery Slot */}
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-3 px-1">
          <Clock className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Delivery Time</h2>
        </div>
        <div className="flex gap-2">
          {DELIVERY_SLOTS.map((slot) => (
            <button
              key={slot.id}
              onClick={() => setSelectedSlot(slot.id)}
              className={`flex-1 rounded-xl py-3 text-center text-sm font-medium transition-all ${
                selectedSlot === slot.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card text-muted-foreground border border-border hover:bg-accent"
              }`}
            >
              {slot.label}
            </button>
          ))}
        </div>
      </section>

      {/* Address */}
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-3 px-1">
          <MapPin className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Delivery Address</h2>
        </div>
        <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your delivery address"
            className="w-full bg-transparent text-sm text-card-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
        <button className="mt-2 flex items-center gap-1 px-1 text-xs text-primary font-medium">
          <MapPin className="h-3 w-3" />
          Use saved address
          <ChevronRight className="h-3 w-3" />
        </button>
      </section>

      {/* Comment */}
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-3 px-1">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Comment</h2>
        </div>
        <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Special requests, allergies, entrance code..."
            rows={2}
            className="w-full bg-transparent text-sm text-card-foreground placeholder:text-muted-foreground outline-none resize-none"
          />
        </div>
      </section>

      {/* Payment Method */}
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-3 px-1">
          <CreditCard className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Payment</h2>
        </div>
        <div className="flex flex-col gap-2">
          {PAYMENT_METHODS.map((method) => (
            <button
              key={method.id}
              onClick={() => setSelectedPayment(method.id)}
              className={`flex items-center gap-3 rounded-2xl p-4 transition-all ${
                selectedPayment === method.id
                  ? "bg-primary/5 border-2 border-primary"
                  : "bg-card border border-border hover:bg-accent"
              }`}
            >
              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                  selectedPayment === method.id ? "border-primary bg-primary" : "border-muted-foreground"
                }`}
              >
                {selectedPayment === method.id && <Check className="h-3 w-3 text-primary-foreground" />}
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-card-foreground">{method.label}</p>
                <p className="text-xs text-muted-foreground">{method.sublabel}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Sticky Place Order */}
      <div className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-md">
        <div className="mx-4 mb-4 rounded-2xl bg-card border border-border p-4 shadow-lg">
          {/* Price breakdown */}
          <div className="flex flex-col gap-1.5 mb-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Subtotal</span>
              <span className="text-xs text-card-foreground">{totalPrice} RUB</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Delivery</span>
              <span className={`text-xs ${deliveryFee === 0 ? "text-primary font-medium" : "text-card-foreground"}`}>
                {deliveryFee === 0 ? "Free" : `${deliveryFee} RUB`}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-1.5">
              <span className="text-sm font-bold text-card-foreground">Total</span>
              <span className="text-sm font-bold text-card-foreground">{finalTotal} RUB</span>
            </div>
          </div>
          <button
            onClick={() => setOrderPlaced(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/20 active:scale-[0.98] transition-transform"
          >
            <ShieldCheck className="h-4 w-4" />
            Place Order - {finalTotal} RUB
          </button>
        </div>
      </div>
    </div>
  )
}
