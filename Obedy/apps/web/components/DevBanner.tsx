"use client";

import { useEffect, useState } from "react";

export function DevBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const version = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev-local";

  return (
    <div className="mb-4 rounded-xl bg-brand-surface px-4 py-2 text-xs text-slate-700 shadow-soft">
      <span className="font-semibold">Dev build</span> · version: {version}
    </div>
  );
}
