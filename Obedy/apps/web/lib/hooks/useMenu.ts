"use client";

import { useState, useEffect, useCallback } from "react";
import { getMenuUI } from "../publicApi";
import type { MenuDayUI } from "../contracts/menu";
import { PublicApiError } from "../publicApi";

export interface UseMenuResult {
  data: MenuDayUI | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useMenu(cityId: string, slotId: string, date: string): UseMenuResult {
  const [data, setData] = useState<MenuDayUI | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchMenu = useCallback(async () => {
    if (!cityId || !slotId || !date) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const menu = await getMenuUI(cityId, slotId, date);
      setData(menu);
    } catch (e) {
      setError(e instanceof Error ? e : new PublicApiError(String(e), "UNKNOWN"));
    } finally {
      setLoading(false);
    }
  }, [cityId, slotId, date]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  return { data, loading, error, refetch: fetchMenu };
}
