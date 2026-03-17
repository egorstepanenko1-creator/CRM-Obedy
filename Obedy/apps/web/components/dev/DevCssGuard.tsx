"use client";

import { useEffect } from "react";
import { toast } from "../../hooks/use-toast";

/**
 * Dev-only guard that checks Tailwind/CSS presence at runtime.
 * If Tailwind utilities are missing, shows a small toast in development.
 */
export function DevCssGuard() {
  if (process.env.NODE_ENV !== "development") return null;

  useEffect(() => {
    try {
      if (typeof window === "undefined" || typeof document === "undefined") return;
      const probe = document.createElement("div");
      probe.className = "flex items-center justify-center p-4 bg-primary text-primary-foreground";
      probe.style.position = "absolute";
      probe.style.left = "-9999px";
      document.body.appendChild(probe);
      const computed = window.getComputedStyle(probe);
      const displayOk = computed && computed.display === "flex";
      const bg = computed && computed.backgroundColor;
      const bgOk =
        !!bg &&
        bg !== "transparent" &&
        bg !== "rgba(0, 0, 0, 0)" &&
        bg !== "hsla(0, 0%, 0%, 0)";
      document.body.removeChild(probe);
      if (!displayOk || !bgOk) {
        toast({
          title: "Tailwind/CSS не загрузился",
          description: "Проверь postcss.config.js и перезапусти dev-сервер.",
        });
      }
    } catch {
      // ignore, guard is best-effort only
    }
  }, []);

  return null;
}

