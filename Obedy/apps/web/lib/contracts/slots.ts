/**
 * Slots contract — maps API response to stable UI model.
 */

export interface SlotUI {
  id: string;
  name: string;
  startTime: string | null;
  endTime: string | null;
  priceModifier: number;
  remaining: number | null;
  incentiveLabel: string | null;
}

/** Raw API response: GET /public/slots returns { slots: RawSlot[] }. */
export interface SlotsResponseRaw {
  slots: RawSlot[];
}

interface RawSlot {
  id: string;
  name: string;
  cutoffTime?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  priceModifier?: number;
  remaining?: number;
  remainingCapacity?: number;
  incentiveType?: string | null;
  incentiveLabel?: string | null;
}

export function mapSlotsResponseToUI(raw: SlotsResponseRaw): SlotUI[] {
  return (raw.slots ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    startTime: s.startTime ?? null,
    endTime: s.endTime ?? null,
    priceModifier: s.priceModifier ?? 0,
    remaining: s.remaining ?? s.remainingCapacity ?? null,
    incentiveLabel: s.incentiveLabel ?? null,
  }));
}
