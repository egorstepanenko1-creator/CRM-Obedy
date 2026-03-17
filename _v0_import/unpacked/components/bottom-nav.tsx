"use client"

import { UtensilsCrossed, ClipboardList, CalendarDays, UserCircle } from "lucide-react"

export type AppScreen = "menu" | "orders" | "subscribe" | "profile"

interface BottomNavProps {
  active: AppScreen
  onNavigate: (screen: AppScreen) => void
}

const NAV_ITEMS: { icon: typeof UtensilsCrossed; label: string; screen: AppScreen }[] = [
  { icon: UtensilsCrossed, label: "Menu", screen: "menu" },
  { icon: ClipboardList, label: "Orders", screen: "orders" },
  { icon: CalendarDays, label: "Subscribe", screen: "subscribe" },
  { icon: UserCircle, label: "Profile", screen: "profile" },
]

export function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md" role="navigation" aria-label="Main navigation">
      <div className="mx-4 mb-4 flex items-center justify-around rounded-2xl bg-card border border-border py-2 shadow-lg backdrop-blur-sm">
        {NAV_ITEMS.map(({ icon: Icon, label, screen }) => {
          const isActive = active === screen
          return (
            <button
              key={screen}
              onClick={() => onNavigate(screen)}
              className={`flex flex-col items-center gap-0.5 px-4 py-1 transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className={`h-5 w-5 ${isActive ? "stroke-[2.5px]" : ""}`} />
              <span className={`text-[10px] ${isActive ? "font-semibold" : "font-medium"}`}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
