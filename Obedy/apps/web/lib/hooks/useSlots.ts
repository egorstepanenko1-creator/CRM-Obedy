"use client";

import { useState, useEffect, useCallback } from "react";
import { getSlotsUI } from "../publicApi";
import type { SlotUI } from "../contracts/slots";
import { PublicApiError } from "../publicApi";

export interface UseSlotsResult {
  data: SlotUI[];
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useSlots(cityId: string, date?: string): UseSlotsResult {
  const [data, setData] = useState<SlotUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchSlots = useCallback(async () => {
    if (!cityId) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const slots = await getSlotsUI(cityId, date);
      setData(Array.isArray(slots) ? slots : []);
    } catch (e) {
      setError(e instanceof Error ? e : new PublicApiError(String(e), "UNKNOWN"));
    } finally {
      setLoading(false);
    }
  }, [cityId, date]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  return { data, loading, error, refetch: fetchSlots };
}
