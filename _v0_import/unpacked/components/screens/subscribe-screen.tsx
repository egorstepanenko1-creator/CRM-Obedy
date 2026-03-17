"use client"

import { useState } from "react"
import Image from "next/image"
import {
  CalendarDays,
  Check,
  Soup,
  Flame,
  Salad,
  ChevronRight,
  Sparkles,
  Info,
} from "lucide-react"

const WEEKDAYS = [
  { key: "mon", label: "Mon", full: "Monday" },
  { key: "tue", label: "Tue", full: "Tuesday" },
  { key: "wed", label: "Wed", full: "Wednesday" },
  { key: "thu", label: "Thu", full: "Thursday" },
  { key: "fri", label: "Fri", full: "Friday" },
]

interface DayPlan {
  soup: { name: string; image: string } | null
  hot: { name: string; image: string } | null
  salad: { name: string; image: string } | null
}

const DEFAULT_PLANS: Record<string, DayPlan> = {
  mon: {
    soup: { name: "Pumpkin Cream Soup", image: "/images/soup-pumpkin.jpg" },
    hot: { name: "Grilled Chicken & Mash", image: "/images/hot-chicken.jpg" },
    salad: { name: "Caesar with Chicken", image: "/images/salad-caesar.jpg" },
  },
  tue: {
    soup: { name: "Chicken Noodle Soup", image: "/images/soup-chicken.jpg" },
    hot: { name: "Beef Stroganoff & Rice", image: "/images/hot-beef.jpg" },
    salad: { name: "Greek Salad", image: "/images/salad-greek.jpg" },
  },
  wed: { soup: null, hot: null, salad: null },
  thu: { soup: null, hot: null, salad: null },
  fri: { soup: null, hot: null, salad: null },
}

const PLANS = [
  {
    id: "3day",
    name: "3-Day Plan",
    days: 3,
    pricePerDay: 370,
    savings: 60,
    popular: false,
  },
  {
    id: "5day",
    name: "5-Day Plan",
    days: 5,
    pricePerDay: 350,
    savings: 200,
    popular: true,
  },
]

function SlotPreview({ icon: Icon, item }: { icon: typeof Soup; item: { name: string; image: string } | null }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
        <Icon className="h-3.5 w-3.5" />
      </div>
      {item ? (
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md">
            <Image src={item.image} alt={item.name} fill className="object-cover" sizes="28px" />
          </div>
          <span className="text-xs text-card-foreground truncate">{item.name}</span>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">Not selected</span>
      )}
    </div>
  )
}

export function SubscribeScreen() {
  const [selectedDays, setSelectedDays] = useState<Set<string>>(new Set(["mon", "tue"]))
  const [selectedPlan, setSelectedPlan] = useState("5day")
  const [expandedDay, setExpandedDay] = useState<string | null>("mon")

  const toggleDay = (day: string) => {
    setSelectedDays((prev) => {
      const next = new Set(prev)
      if (next.has(day)) {
        next.delete(day)
      } else {
        next.add(day)
      }
      return next
    })
  }

  const activePlan = PLANS.find((p) => p.id === selectedPlan)!

  return (
    <div className="px-4 pt-6 pb-28">
      {/* Header */}
      <div className="mb-6 px-1">
        <h1 className="text-lg font-bold text-foreground">Weekly Subscription</h1>
        <p className="text-xs text-muted-foreground mt-1">Plan your lunches for the week and save</p>
      </div>

      {/* Savings banner */}
      <div className="mb-5 rounded-2xl bg-primary/5 border border-primary/15 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Save up to 200 RUB/week</p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              Subscribe to a weekly plan and get a discount on every lunch box. Cancel anytime.
            </p>
          </div>
        </div>
      </div>

      {/* Plan selector */}
      <section className="mb-5">
        <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Choose Your Plan</h2>
        <div className="flex gap-3">
          {PLANS.map((plan) => (
            <button
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`relative flex-1 rounded-2xl p-4 text-left transition-all ${
                selectedPlan === plan.id
                  ? "bg-primary/5 border-2 border-primary shadow-sm"
                  : "bg-card border border-border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-2 right-3 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold text-primary-foreground">
                  BEST VALUE
                </div>
              )}
              <p className="text-sm font-bold text-card-foreground">{plan.name}</p>
              <p className="text-xl font-bold text-primary mt-1">{plan.pricePerDay} <span className="text-xs font-normal text-muted-foreground">RUB/day</span></p>
              <p className="text-[11px] text-primary font-medium mt-1">Save {plan.savings} RUB/week</p>
            </button>
          ))}
        </div>
      </section>

      {/* Day selector */}
      <section className="mb-5">
        <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Select Days</h2>
        <div className="flex gap-2">
          {WEEKDAYS.map(({ key, label }) => {
            const isSelected = selectedDays.has(key)
            return (
              <button
                key={key}
                onClick={() => toggleDay(key)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-3 transition-all ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-card text-muted-foreground border border-border"
                }`}
              >
                <span className="text-xs font-semibold">{label}</span>
                {isSelected && (
                  <div className="flex h-4 w-4 items-center justify-center rounded-full bg-primary-foreground">
                    <Check className="h-2.5 w-2.5 text-primary" />
                  </div>
                )}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1.5 mt-2 px-1">
          <Info className="h-3 w-3 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground">
            {selectedDays.size} days selected - Menu changes daily, selections shown are examples
          </span>
        </div>
      </section>

      {/* Day plans */}
      <section className="mb-5">
        <h2 className="text-sm font-semibold text-foreground mb-3 px-1">Your Week</h2>
        <div className="flex flex-col gap-2">
          {WEEKDAYS.map(({ key, full }) => {
            const isSelected = selectedDays.has(key)
            const plan = DEFAULT_PLANS[key]
            const isExpanded = expandedDay === key
            const hasItems = plan.soup || plan.hot || plan.salad
            const filledSlots = [plan.soup, plan.hot, plan.salad].filter(Boolean).length

            return (
              <div
                key={key}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isSelected ? "bg-card border-border shadow-sm" : "bg-muted/50 border-transparent opacity-50"
                }`}
              >
                <button
                  onClick={() => setExpandedDay(isExpanded ? null : key)}
                  className="flex w-full items-center justify-between p-4"
                  disabled={!isSelected}
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      isSelected ? "bg-primary/10" : "bg-muted"
                    }`}>
                      <CalendarDays className={`h-4 w-4 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div className="text-left">
                      <p className={`text-sm font-semibold ${isSelected ? "text-card-foreground" : "text-muted-foreground"}`}>
                        {full}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {!isSelected ? "Not included" : hasItems ? `${filledSlots}/3 dishes selected` : "Tap to plan meals"}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                  )}
                </button>

                {isExpanded && isSelected && (
                  <div className="border-t border-border px-4 pb-4 pt-3">
                    <div className="flex flex-col gap-2.5">
                      <SlotPreview icon={Soup} item={plan.soup} />
                      <SlotPreview icon={Flame} item={plan.hot} />
                      <SlotPreview icon={Salad} item={plan.salad} />
                    </div>
                    <button className="mt-3 w-full rounded-xl bg-accent py-2.5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors">
                      Edit Meals
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Summary + CTA */}
      <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
        <div className="flex flex-col gap-1.5 mb-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{selectedDays.size} lunches x {activePlan.pricePerDay} RUB</span>
            <span className="text-xs text-card-foreground">{selectedDays.size * activePlan.pricePerDay} RUB</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Weekly savings</span>
            <span className="text-xs text-primary font-medium">-{activePlan.savings} RUB</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="text-sm font-bold text-card-foreground">Weekly Total</span>
            <span className="text-sm font-bold text-card-foreground">{selectedDays.size * activePlan.pricePerDay} RUB</span>
          </div>
        </div>
        <button className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/20 active:scale-[0.98] transition-transform">
          Start Subscription
        </button>
      </div>
    </div>
  )
}
