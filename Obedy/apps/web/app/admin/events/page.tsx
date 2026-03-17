"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { safeErrorMessage } from "../../../lib/adminSafeError";
import { BackButton } from "../../../components/BackButton";

type EventRow = {
  id: string;
  eventType: string;
  status: "pending" | "processed";
  createdAt: string;
  processedAt?: string;
  orderId?: string;
  retries: number;
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [eventType, setEventType] = useState<string>("");
  const [date, setDate] = useState<string>("");

  const load = useCallback(
    async (cursor?: string, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("limit", "50");
        if (status) params.set("status", status);
        if (eventType) params.set("eventType", eventType);
        if (date) params.set("date", date);
        if (cursor) params.set("cursor", cursor);
        const res = await apiFetch<{
          ok: boolean;
          events: EventRow[];
          nextCursor: string | null;
        }>(`/admin/events?${params.toString()}`);
        if (append) {
          setEvents((prev) => [...prev, ...(res.events ?? [])]);
        } else {
          setEvents(res.events ?? []);
        }
        setNextCursor(res.nextCursor ?? null);
      } catch (e) {
        setError(safeErrorMessage(e, "Не удалось загрузить события. Попробуйте ещё раз."));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [status, eventType, date]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = () => {
    setNextCursor(null);
    void load();
  };

  const loadMore = () => {
    if (nextCursor && !loadingMore) void load(nextCursor, true);
  };

  if (loading && events.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">События интеграций</h1>
          <BackButton href="/admin/orders" />
        </div>
        <p className="text-sm text-slate-500">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">События интеграций</h1>
        <BackButton href="/admin/orders" />
      </div>
      <p className="text-xs text-slate-600">
        Мониторинг EventLog для отладки n8n и интеграций. Pending = ещё не обработаны (processedAt пуст).
      </p>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-brand-soft bg-brand-surface p-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Статус</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-brand-soft bg-white px-2 py-1.5 text-sm"
          >
            <option value="">Все</option>
            <option value="pending">Pending</option>
            <option value="processed">Processed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Тип</span>
          <input
            type="text"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            placeholder="ORDER_CREATED"
            className="w-48 rounded-lg border border-brand-soft bg-white px-2 py-1.5 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Дата</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-brand-soft bg-white px-2 py-1.5 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={applyFilters}
          className="h-9 rounded-lg bg-brand-deep px-3 text-sm font-medium text-white hover:bg-brand-accent"
        >
          Применить
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-brand-soft bg-brand-surface">
              <th className="px-4 py-3 font-semibold text-slate-800">id</th>
              <th className="px-4 py-3 font-semibold text-slate-800">eventType</th>
              <th className="px-4 py-3 font-semibold text-slate-800">status</th>
              <th className="px-4 py-3 font-semibold text-slate-800">createdAt</th>
              <th className="px-4 py-3 font-semibold text-slate-800">processedAt</th>
              <th className="px-4 py-3 font-semibold text-slate-800">retries</th>
              <th className="px-4 py-3 font-semibold text-slate-800">orderId</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-brand-soft/50">
                <td className="max-w-[120px] truncate px-4 py-2 font-mono text-xs text-slate-700" title={e.id}>
                  {e.id}
                </td>
                <td className="px-4 py-2 font-medium text-slate-800">{e.eventType}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      e.status === "pending" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {e.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-slate-600">
                  {new Date(e.createdAt).toLocaleString("ru-RU")}
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-slate-600">
                  {e.processedAt ? new Date(e.processedAt).toLocaleString("ru-RU") : "—"}
                </td>
                <td className="px-4 py-2 text-slate-600">{e.retries}</td>
                <td className="max-w-[100px] truncate px-4 py-2 font-mono text-xs text-slate-600" title={e.orderId ?? ""}>
                  {e.orderId ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {events.length === 0 && !loading && (
        <div className="rounded-xl border border-brand-soft bg-brand-surface p-6 text-center text-sm text-slate-600">
          Нет событий по выбранным фильтрам.
        </div>
      )}

      {nextCursor && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="h-11 rounded-xl border border-brand-soft bg-white px-4 text-sm font-medium text-slate-700 hover:bg-brand-surface disabled:opacity-60"
          >
            {loadingMore ? "Загрузка…" : "Ещё"}
          </button>
        </div>
      )}
    </div>
  );
}
