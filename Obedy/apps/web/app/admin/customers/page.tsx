"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../../lib/apiClient";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type CustomerProfile = {
  name: string | null;
  source: string;
  tags: string[];
  comment: string | null;
  lastOrderDate: string | null;
  ordersCount: number;
  totalSpent: number;
  avgOrderValue: number;
};

type Customer = {
  id: string;
  phone: string;
  role: string;
  profile: CustomerProfile | null;
};

type CustomersResponse = { ok: boolean; customers: Customer[] };

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sleepingDays, setSleepingDays] = useState<string>("");
  const [source, setSource] = useState<string>("");
  const [tag, setTag] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [emitLoading, setEmitLoading] = useState(false);
  const [emitResult, setEmitResult] = useState<string | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (sleepingDays) params.set("sleepingDays", sleepingDays);
      if (source) params.set("source", source);
      if (tag) params.set("tag", tag);
      const res = await apiFetch<CustomersResponse>(`/admin/customers?${params.toString()}`);
      setCustomers(res.customers);
    } catch (err: unknown) {
      setError(safeErrorMessage(err, "Не удалось загрузить клиентов. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [sleepingDays, source, tag]);

  const handleEmitSleeping = async (days: number) => {
    setEmitLoading(true);
    setEmitResult(null);
    try {
      const res = await apiFetch<{ ok: boolean; emitted: number }>("/admin/customers/sleeping/emit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sleepingDays: days }),
      });
      setEmitResult(`Создано событий для n8n: ${res.emitted}`);
    } catch (err: unknown) {
      setEmitResult(safeErrorMessage(err, "Не удалось отправить события."));
    } finally {
      setEmitLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Клиенты (CRM)</h1>
        <div className="flex gap-2">
          <Link
            href="/admin/orders"
            className="rounded-xl bg-brand-soft px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            Заказы
          </Link>
          <Link
            href="/admin/kitchen"
            className="rounded-xl bg-brand-soft px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            Кухня
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-brand-surface p-4 shadow-soft">
        <div>
          <label className="block text-xs text-slate-500">Спящие (дней)</label>
          <select
            value={sleepingDays}
            onChange={(e) => setSleepingDays(e.target.value)}
            className="mt-0.5 rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          >
            <option value="">—</option>
            <option value="7">7</option>
            <option value="30">30</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500">Источник</label>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-0.5 rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          >
            <option value="">Все</option>
            <option value="PWA">PWA</option>
            <option value="VK">VK</option>
            <option value="PHONE">Телефон</option>
            <option value="OFFLINE">Офлайн</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500">Тег</label>
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="VIP, NEW…"
            className="mt-0.5 w-28 rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => loadCustomers()}
          className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-semibold text-white shadow-soft"
        >
          Обновить
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleEmitSleeping(7)}
            disabled={emitLoading}
            className="rounded-xl bg-brand-success/90 px-4 py-2 text-sm font-semibold text-white shadow-soft disabled:opacity-60"
          >
            {emitLoading ? "…" : "Создать события для n8n (7 дн.)"}
          </button>
        </div>
      </div>

      {emitResult && (
        <div className="rounded-xl bg-brand-surface px-3 py-2 text-sm text-slate-700">
          {emitResult}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500">Загрузка…</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-soft bg-brand-surface/50">
                <th className="p-3 font-semibold text-slate-700">Телефон</th>
                <th className="p-3 font-semibold text-slate-700">Имя</th>
                <th className="p-3 font-semibold text-slate-700">Источник</th>
                <th className="p-3 font-semibold text-slate-700">Теги</th>
                <th className="p-3 font-semibold text-slate-700">Заказов</th>
                <th className="p-3 font-semibold text-slate-700">Потрачено</th>
                <th className="p-3 font-semibold text-slate-700">Последний заказ</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-b border-brand-soft/50">
                  <td className="p-3">
                    <Link href={`/admin/customers/${c.id}`} className="font-mono text-xs text-brand-deep hover:underline">
                      {c.phone}
                    </Link>
                  </td>
                  <td className="p-3">{c.profile?.name ?? "—"}</td>
                  <td className="p-3">
                    <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs">
                      {c.profile?.source ?? "—"}
                    </span>
                  </td>
                  <td className="p-3">
                    {c.profile?.tags?.length
                      ? c.profile.tags.map((t) => (
                          <span
                            key={t}
                            className="mr-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
                          >
                            {t}
                          </span>
                        ))
                      : "—"}
                  </td>
                  <td className="p-3">{c.profile?.ordersCount ?? 0}</td>
                  <td className="p-3">{c.profile?.totalSpent ?? 0} ₽</td>
                  <td className="p-3 text-xs text-slate-500">
                    {c.profile?.lastOrderDate
                      ? new Date(c.profile.lastOrderDate).toLocaleDateString("ru-RU")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {customers.length === 0 && (
            <div className="p-6 text-center text-sm text-slate-500">Нет клиентов по выбранным фильтрам</div>
          )}
        </div>
      )}
    </div>
  );
}
