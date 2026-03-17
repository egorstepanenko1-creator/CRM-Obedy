"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type Slot = {
  id: string;
  cityId: string;
  cityName: string;
  name: string;
  cutoffTime: string;
  startTime: string;
  endTime: string;
  maxOrdersPerDay: number | null;
  priceModifier?: number;
  incentiveType?: "NONE" | "FREE_DELIVERY" | "BONUS";
  incentiveLabel?: string;
};

export default function AdminSlotsPage() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draftMax, setDraftMax] = useState<Record<string, string>>({});
  const [draftModifier, setDraftModifier] = useState<Record<string, string>>({});
  const [draftIncentive, setDraftIncentive] = useState<Record<string, { type: string; label: string }>>({});

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; slots: Slot[] }>("/admin/slots");
      setSlots(res.slots ?? []);
      setDraftMax((prev) => {
        const next = { ...prev };
        (res.slots ?? []).forEach((s) => {
          next[s.id] = s.maxOrdersPerDay != null ? String(s.maxOrdersPerDay) : "";
        });
        return next;
      });
      setDraftModifier((prev) => {
        const next = { ...prev };
        (res.slots ?? []).forEach((s) => {
          next[s.id] = s.priceModifier != null ? String(s.priceModifier) : "0";
        });
        return next;
      });
      setDraftIncentive((prev) => {
        const next = { ...prev };
        (res.slots ?? []).forEach((s) => {
          next[s.id] = {
            type: s.incentiveType ?? "NONE",
            label: s.incentiveLabel ?? "",
          };
        });
        return next;
      });
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить слоты. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSlot = async (slot: Slot) => {
    const raw = draftMax[slot.id] ?? "";
    const value = raw.trim() === "" ? null : Math.max(0, parseInt(raw, 10));
    if (value !== null && isNaN(value)) return;
    const modRaw = draftModifier[slot.id] ?? "0";
    const priceModifier = parseInt(modRaw, 10);
    if (isNaN(priceModifier)) return;
    const inc = draftIncentive[slot.id] ?? { type: "NONE", label: "" };
    setSavingId(slot.id);
    try {
      await apiFetch<{ ok: boolean }>(`/admin/slots/${slot.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          maxOrdersPerDay: value,
          priceModifier,
          incentiveType: inc.type === "NONE" ? "NONE" : inc.type,
          incentiveLabel: inc.type !== "NONE" && inc.label.trim() ? inc.label.trim() : null,
        }),
      });
      setSlots((prev) =>
        prev.map((s) =>
          s.id === slot.id
            ? { ...s, maxOrdersPerDay: value, priceModifier, incentiveType: inc.type as Slot["incentiveType"], incentiveLabel: inc.label || undefined }
            : s
        )
      );
    } catch {
      setError("Не удалось сохранить");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">Слоты и лимиты</h1>
          <BackButton href="/admin/orders" />
        </div>
        <p className="text-sm text-slate-500">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Слоты и лимиты</h1>
        <BackButton href="/admin/orders" />
      </div>
      <p className="text-xs text-slate-600">
        Лимит заказов в день: если задан, новые заказы на этот слот/дату будут отклоняться при достижении лимита.
      </p>
      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-brand-soft bg-brand-surface">
              <th className="px-4 py-3 font-semibold text-slate-800">Город</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Слот</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Лимит заказов/день</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Модификатор доставки (₽)</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Стимул</th>
              <th className="px-4 py-3 font-semibold text-slate-800" />
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => (
              <tr key={slot.id} className="border-b border-brand-soft/50">
                <td className="px-4 py-2 text-slate-700">{slot.cityName}</td>
                <td className="px-4 py-2 font-medium text-slate-800">{slot.name}</td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    min={0}
                    value={draftMax[slot.id] ?? ""}
                    onChange={(e) =>
                      setDraftMax((prev) => ({ ...prev, [slot.id]: e.target.value }))
                    }
                    placeholder="без лимита"
                    className="w-24 rounded-lg border border-brand-soft px-2 py-1 text-sm"
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    value={draftModifier[slot.id] ?? "0"}
                    onChange={(e) =>
                      setDraftModifier((prev) => ({ ...prev, [slot.id]: e.target.value }))
                    }
                    placeholder="0"
                    title="+20 или -20 для слотов"
                    className="w-16 rounded-lg border border-brand-soft px-2 py-1 text-sm"
                  />
                </td>
                <td className="px-4 py-2">
                  <select
                    value={draftIncentive[slot.id]?.type ?? "NONE"}
                    onChange={(e) =>
                      setDraftIncentive((prev) => ({
                        ...prev,
                        [slot.id]: { ...(prev[slot.id] ?? { type: "NONE", label: "" }), type: e.target.value },
                      }))
                    }
                    className="w-32 rounded-lg border border-brand-soft px-2 py-1 text-xs"
                  >
                    <option value="NONE">Нет</option>
                    <option value="FREE_DELIVERY">Бесплатная доставка</option>
                    <option value="BONUS">Бонусы</option>
                  </select>
                  {(draftIncentive[slot.id]?.type === "FREE_DELIVERY" || draftIncentive[slot.id]?.type === "BONUS") && (
                    <input
                      type="text"
                      value={draftIncentive[slot.id]?.label ?? ""}
                      onChange={(e) =>
                        setDraftIncentive((prev) => ({
                          ...prev,
                          [slot.id]: { ...(prev[slot.id] ?? { type: "NONE", label: "" }), label: e.target.value },
                        }))
                      }
                      placeholder="Подпись"
                      className="ml-1 w-36 rounded-lg border border-brand-soft px-2 py-1 text-xs"
                    />
                  )}
                </td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => saveSlot(slot)}
                    disabled={savingId === slot.id}
                    className="rounded-lg bg-brand-deep px-3 py-1 text-xs font-medium text-white hover:bg-brand-accent disabled:opacity-70"
                  >
                    {savingId === slot.id ? "Сохранение…" : "Сохранить"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
