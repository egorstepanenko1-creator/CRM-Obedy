"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage, displayCityName } from "../../../lib/adminSafeError";

type City = { id: string; name: string };
type KitchenLoadSlot = {
  slotId: string;
  slotName: string;
  startTime: string;
  endTime: string;
  ordersCount: number;
  priceModifier: number;
};

export default function AdminKitchenLoadPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<KitchenLoadSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    setDate(`${y}-${m}-${d}`);
  }, []);

  useEffect(() => {
    const loadCities = async () => {
      try {
        const res = await apiFetch<{ cities: City[] }>("/public/cities");
        setCities(res.cities ?? []);
        if (res.cities?.length) setCityId(res.cities[0].id);
      } catch {
        setError("Не удалось загрузить города");
      }
    };
    void loadCities();
  }, []);

  const load = useCallback(async () => {
    if (!cityId || !date) {
      setSlots([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; slots: KitchenLoadSlot[] }>(
        `/admin/kitchen/load?cityId=${encodeURIComponent(cityId)}&date=${encodeURIComponent(date)}`
      );
      setSlots(res.slots ?? []);
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить данные. Попробуйте ещё раз."));
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [cityId, date]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!cityId || !date) return;
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [cityId, date, load]);

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Загрузка по слотам</h1>
        <BackButton href="/admin" />
      </div>
      <p className="text-sm text-slate-600">
        Количество заказов по слотам доставки на выбранную дату. Обновление каждые 30 сек.
      </p>

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Город</span>
          <select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {displayCityName(c.name)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Дата</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          />
        </label>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
          >
            Повторить
          </button>
        </div>
      )}

      {loading && slots.length === 0 ? (
        <p className="text-sm text-slate-500">Загрузка...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-soft bg-slate-50">
                <th className="px-4 py-3 font-semibold text-slate-800">Слот</th>
                <th className="px-4 py-3 font-semibold text-slate-800">Заказов</th>
                <th className="px-4 py-3 font-semibold text-slate-800">Модификатор</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s.slotId} className="border-b border-brand-soft/50 last:border-0">
                  <td className="px-4 py-2 font-medium text-slate-800">
                    {s.startTime}–{s.endTime} ({s.slotName})
                  </td>
                  <td className="px-4 py-2 text-slate-700">{s.ordersCount}</td>
                  <td className="px-4 py-2 text-slate-700">
                    {s.priceModifier > 0 ? `+${s.priceModifier}` : s.priceModifier}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
