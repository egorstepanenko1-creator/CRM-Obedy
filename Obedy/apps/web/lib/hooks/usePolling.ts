"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_INTERVAL_MS = 15_000;

/**
 * Polling that runs only when tab is visible. Call triggerRefresh() to refresh immediately.
 */
export function usePolling(
  refreshFn: () => void | Promise<void>,
  intervalMs: number = DEFAULT_INTERVAL_MS,
  enabled: boolean = true
): { lastUpdated: Date | null; triggerRefresh: () => Promise<void> } {
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const refreshRef = useRef(refreshFn);
  refreshRef.current = refreshFn;

  const triggerRefresh = useCallback(async () => {
    await refreshRef.current?.();
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void (async () => {
        await refreshRef.current?.();
        setLastUpdated(new Date());
      })();
    };

    const schedule = () => {
      if (document.visibilityState !== "visible") return;
      intervalId = setInterval(tick, intervalMs);
    };

    const handleVisibility = () => {
      if (intervalId != null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      if (document.visibilityState === "visible" && enabled) schedule();
    };

    schedule();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (intervalId != null) clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, intervalMs]);

  return { lastUpdated, triggerRefresh };
}

/** Format time as HH:MM:SS for "Обновлено" display. */
export function formatUpdatedTime(d: Date): string {
  return d.toTimeString().slice(0, 8);
}
