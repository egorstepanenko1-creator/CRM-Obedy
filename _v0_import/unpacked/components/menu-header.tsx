"use client"

import { Bell, User } from "lucide-react"

export function MenuHeader() {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const formatted = tomorrow.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  })

  return (
    <header className="flex items-center justify-between px-1">
      <div>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-primary-foreground">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9v-2h2v2zm0-4H9V7h2v5zm4 4h-2v-2h2v2zm0-4h-2V7h2v5z" fill="currentColor" opacity="0.3"/>
              <path d="M18 8.5c-.83 0-1.5-.67-1.5-1.5S17.17 5.5 18 5.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" fill="currentColor"/>
              <path d="M4 19h16v2H4z" fill="currentColor"/>
              <path d="M6 13c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V9H6v4z" fill="currentColor"/>
              <path d="M18 7H6c-1.1 0-2 .9-2 2v.5h16V9c0-1.1-.9-2-2-2z" fill="currentColor"/>
            </svg>
          </div>
          <h1 className="text-lg font-bold text-foreground">{"Daily Kitchen"}</h1>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {"Menu for"} {formatted}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground transition-colors" aria-label="Notifications">
          <Bell className="h-4.5 w-4.5" />
        </button>
        <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground transition-colors" aria-label="Profile">
          <User className="h-4.5 w-4.5" />
        </button>
      </div>
    </header>
  )
}
