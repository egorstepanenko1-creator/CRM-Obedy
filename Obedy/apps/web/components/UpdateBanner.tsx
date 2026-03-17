"use client";

import { useEffect, useState, useRef } from "react";
import { getApiBaseUrl } from "../lib/apiClient";
import { toast } from "../hooks/use-toast";
import { Button } from "./ui/button";
import { UI_TEXT } from "../lib/i18n";

export function UpdateBanner() {
  const [visible, setVisible] = useState(false);
  const toastShown = useRef(false);

  useEffect(() => {
    if (typeof process !== "undefined" && process.env.NODE_ENV === "development") return;
    let cancelled = false;
    const check = async () => {
      try {
        const base = getApiBaseUrl();
        const url = base ? `${base}/version` : "";
        if (!url) return;
        const res = await fetch(url);
        if (!res.ok || cancelled) return;
        const text = await res.text();
        let data: { version?: string };
        try {
          data = JSON.parse(text) as { version?: string };
        } catch {
          return;
        }
        if (!data?.version || typeof window === "undefined" || cancelled) return;
        const stored = window.localStorage.getItem("app_version_seen");
        if (stored !== data.version) {
          setVisible(true);
        }
      } catch {
        // ignore
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!visible || toastShown.current) return;
    toastShown.current = true;
    const onReload = () => {
      if (typeof window === "undefined") return;
      window.localStorage.setItem("app_version_seen", new Date().toISOString());
      window.location.reload();
    };
    toast({
      title: UI_TEXT.updateAvailableTitle,
      description: (
        <div className="flex flex-col gap-2">
          <p className="text-sm">{UI_TEXT.updateAvailableDescription}</p>
          <Button size="sm" onClick={onReload} className="w-fit">
            {UI_TEXT.updateButton}
          </Button>
        </div>
      ),
    });
  }, [visible]);

  return null;
}

