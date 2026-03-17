"use client"

import { useState } from "react"
import {
  Phone,
  MapPin,
  Bell,
  HelpCircle,
  ChevronRight,
  LogOut,
  User,
  Pencil,
  Check,
  X,
  Plus,
  Trash2,
  Star,
} from "lucide-react"

interface Address {
  id: string
  label: string
  value: string
  isDefault: boolean
}

const INITIAL_ADDRESSES: Address[] = [
  { id: "1", label: "Office", value: "Tverskaya St. 12, Floor 5, Moscow", isDefault: true },
  { id: "2", label: "Home", value: "Lenina St. 45, Apt 12, Moscow", isDefault: false },
]

export function ProfileScreen() {
  const [phone, setPhone] = useState("+7 (999) 123-45-67")
  const [editingPhone, setEditingPhone] = useState(false)
  const [tempPhone, setTempPhone] = useState(phone)
  const [addresses, setAddresses] = useState(INITIAL_ADDRESSES)
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    newMenu: true,
    promotions: false,
  })

  const savePhone = () => {
    setPhone(tempPhone)
    setEditingPhone(false)
  }

  const cancelPhoneEdit = () => {
    setTempPhone(phone)
    setEditingPhone(false)
  }

  const toggleDefault = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    )
  }

  const removeAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id))
  }

  return (
    <div className="px-4 pt-6 pb-28">
      {/* Header + Avatar */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative mb-3">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 ring-4 ring-background">
            <User className="h-9 w-9 text-primary" />
          </div>
          <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
            <Pencil className="h-3 w-3" />
          </button>
        </div>
        <h1 className="text-lg font-bold text-foreground">Alexey K.</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Customer since Feb 2026</p>

        {/* Quick stats */}
        <div className="flex items-center gap-6 mt-4">
          <div className="flex flex-col items-center">
            <span className="text-lg font-bold text-foreground">24</span>
            <span className="text-[10px] text-muted-foreground">Orders</span>
          </div>
          <div className="h-8 w-px bg-border" />
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-0.5">
              <Star className="h-3.5 w-3.5 text-chart-3 fill-chart-3" />
              <span className="text-lg font-bold text-foreground">4.9</span>
            </div>
            <span className="text-[10px] text-muted-foreground">Rating</span>
          </div>
          <div className="h-8 w-px bg-border" />
          <div className="flex flex-col items-center">
            <span className="text-lg font-bold text-primary">320</span>
            <span className="text-[10px] text-muted-foreground">Bonus RUB</span>
          </div>
        </div>
      </div>

      {/* Phone */}
      <section className="mb-5">
        <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Phone Number</h2>
        <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
          {editingPhone ? (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary shrink-0" />
              <input
                type="tel"
                value={tempPhone}
                onChange={(e) => setTempPhone(e.target.value)}
                className="flex-1 bg-transparent text-sm text-card-foreground outline-none"
                autoFocus
              />
              <button
                onClick={savePhone}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={cancelPhoneEdit}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => { setTempPhone(phone); setEditingPhone(true) }}
              className="flex w-full items-center gap-3"
            >
              <Phone className="h-4 w-4 text-primary" />
              <span className="flex-1 text-left text-sm text-card-foreground">{phone}</span>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>
      </section>

      {/* Saved Addresses */}
      <section className="mb-5">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-semibold text-foreground">Saved Addresses</h2>
          <button className="flex items-center gap-1 text-xs text-primary font-medium">
            <Plus className="h-3 w-3" />
            Add
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`rounded-2xl border p-4 shadow-sm transition-all ${
                addr.isDefault ? "bg-primary/5 border-primary/20" : "bg-card border-border"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 mt-0.5">
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-card-foreground">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{addr.value}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!addr.isDefault && (
                    <button
                      onClick={() => toggleDefault(addr.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-accent text-muted-foreground transition-colors"
                      title="Set as default"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => removeAddress(addr.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-3 px-1">
          <Bell className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
        </div>
        <div className="rounded-2xl bg-card border border-border shadow-sm overflow-hidden">
          {[
            { key: "orderUpdates" as const, label: "Order Updates", desc: "Status changes and delivery" },
            { key: "newMenu" as const, label: "New Menu", desc: "Daily menu notifications" },
            { key: "promotions" as const, label: "Promotions", desc: "Deals and special offers" },
          ].map(({ key, label, desc }, idx) => (
            <div
              key={key}
              className={`flex items-center justify-between p-4 ${
                idx < 2 ? "border-b border-border" : ""
              }`}
            >
              <div>
                <p className="text-sm font-medium text-card-foreground">{label}</p>
                <p className="text-[11px] text-muted-foreground">{desc}</p>
              </div>
              <button
                onClick={() => setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  notifications[key] ? "bg-primary" : "bg-muted"
                }`}
                role="switch"
                aria-checked={notifications[key]}
              >
                <div
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform ${
                    notifications[key] ? "translate-x-5.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Support */}
      <section className="mb-5">
        <button className="flex w-full items-center gap-3 rounded-2xl bg-card border border-border p-4 shadow-sm hover:bg-accent transition-colors">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <HelpCircle className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-medium text-card-foreground">Support</p>
            <p className="text-[11px] text-muted-foreground">Questions or issues with your order</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      </section>

      {/* Logout */}
      <button className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border py-3.5 text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors">
        <LogOut className="h-4 w-4" />
        Log Out
      </button>
    </div>
  )
}
