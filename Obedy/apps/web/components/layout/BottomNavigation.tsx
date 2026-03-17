"use client";

import * as React from "react";
import Link from "next/link";
import { UtensilsCrossed, ClipboardList, CalendarDays, UserCircle } from "lucide-react";
import { cn } from "../../lib/utils";

export type AppScreen = "menu" | "orders" | "subscribe" | "profile";

const NAV_ITEMS: { icon: React.ElementType; label: string; screen: AppScreen; href: string }[] = [
  { icon: UtensilsCrossed, label: "Меню", screen: "menu", href: "/menu" },
  { icon: ClipboardList, label: "Заказы", screen: "orders", href: "/orders" },
  { icon: CalendarDays, label: "Подписка", screen: "subscribe", href: "/subscription" },
  { icon: UserCircle, label: "Профиль", screen: "profile", href: "/profile" },
];

export function BottomNavigation({ active }: { active: AppScreen }) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
      role="navigation"
      aria-label="Основная навигация"
    >
      <div className="mx-4 mb-2 mt-2 flex items-center justify-around rounded-2xl bg-card border border-border py-2 shadow-sm">
        {NAV_ITEMS.map(({ icon: Icon, label, screen, href }) => {
          const isActive = active === screen;
          return (
            <Link
              key={screen}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-4 py-1 transition-colors rounded-lg",
                isActive ? "text-primary font-semibold" : "text-muted-foreground"
              )}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className={cn("h-5 w-5", isActive && "stroke-[2.5px]")} />
              <span className="text-[10px]">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
