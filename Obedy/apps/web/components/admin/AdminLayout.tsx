"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "../../lib/utils";
import { useAuth } from "../../lib/auth";

const SIDEBAR_WIDTH = 240;

const NAV_ITEMS: { href: string; label: string }[] = [
  { href: "/admin/dashboard", label: "Дашборд" },
  { href: "/admin/orders", label: "Заказы" },
  { href: "/admin/kitchen", label: "Кухня" },
  { href: "/admin/menu-day", label: "Меню" },
  { href: "/admin/slots", label: "Слоты" },
  { href: "/admin/analytics/overview", label: "Аналитика" },
];

type AdminLayoutProps = {
  children: ReactNode;
};

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className="fixed left-0 top-0 z-20 flex h-screen w-[240px] flex-col border-r border-border bg-card"
        style={{ width: SIDEBAR_WIDTH }}
      >
        <div className="flex h-14 items-center border-b border-border px-4">
          <Link href="/admin/dashboard" className="text-sm font-semibold text-foreground">
            Админка
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-3">
          {NAV_ITEMS.map(({ href, label }) => {
            const isActive =
              pathname === href ||
              (href !== "/admin/dashboard" && pathname?.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Выйти из админки?")) {
                logout();
              }
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            Выйти
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-auto pl-[240px]">
        {children}
      </main>
    </div>
  );
}
