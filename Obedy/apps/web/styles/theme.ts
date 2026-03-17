/** Design tokens from v0 palette. CSS vars in globals.css drive Tailwind. */

export const theme = {
  colors: {
    background: "oklch(0.98 0.005 145)",
    foreground: "oklch(0.22 0.02 150)",
    primary: "oklch(0.52 0.14 150)",
    muted: "oklch(0.96 0.01 145)",
    mutedForeground: "oklch(0.50 0.02 150)",
    border: "oklch(0.91 0.02 145)",
    ring: "oklch(0.52 0.14 150)",
  },
  radius: { default: "0.875rem", sm: "calc(var(--radius) - 4px)", lg: "var(--radius)" },
  spacing: { 2: "0.5rem", 4: "1rem", 6: "1.5rem", 8: "2rem" },
} as const;
