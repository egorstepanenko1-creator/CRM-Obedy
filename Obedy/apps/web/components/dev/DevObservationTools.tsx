"use client";

import { useEffect, useRef, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";

/** Dev-only: grid overlay when ?debugLayout=1. */
function DebugGridOverlay() {
  const searchParams = useSearchParams();
  const show = isDev && searchParams.get("debugLayout") === "1";
  if (!show) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[9999] opacity-[0.08]"
      style={{
        backgroundImage: `
          linear-gradient(rgba(0,0,0,1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,0,0,1) 1px, transparent 1px)
        `,
        backgroundSize: "8px 8px",
      }}
    />
  );
}

/** Dev-only: log page load and slow render time. */
function PageLoadMarker() {
  const pathname = usePathname();
  const startRef = useRef(performance.now());
  const prevPathRef = useRef<string | null>(null);

  if (pathname !== prevPathRef.current) {
    startRef.current = performance.now();
    prevPathRef.current = pathname;
  }

  useEffect(() => {
    if (!isDev) return;
    const path = pathname || "/";
    const elapsed = performance.now() - startRef.current;
    console.info(`[PAGE] ${path} loaded`);
    if (elapsed > 200) {
      console.info(`Render time ${path}:`, Math.round(elapsed), "ms");
    }
  }, [pathname]);

  return null;
}

function DevObservationToolsInner() {
  return (
    <>
      <Suspense fallback={null}>
        <DebugGridOverlay />
      </Suspense>
      <PageLoadMarker />
    </>
  );
}

/** Dev-only observation tools: debug grid (?debugLayout=1), page load log, slow render log. */
export function DevObservationTools() {
  if (!isDev) return null;
  return (
    <Suspense fallback={null}>
      <DevObservationToolsInner />
    </Suspense>
  );
}
