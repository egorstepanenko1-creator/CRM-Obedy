"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../../../lib/apiClient";
import { safeErrorMessage } from "../../../../lib/adminSafeError";
import { BackButton } from "../../../../components/BackButton";

type OverviewResponse = {
  ok: boolean;
  ordersToday: number;
  ordersTodayBySlot: Record<string, number>;
  revenueToday: number;
  avgCheck7d: number;
  ordersLast7Days: { date: string; count: number; revenue: number }[];
  totalOrders7d: number;
  totalRevenue7d: number;
  totalUsers: number;
  newUsers7d: number;
  activeBuyers30d: number;
  repeatBuyers30dPercent: number;
  ordersBySource7d: Record<string, number>;
  companyOrdersToday: number;
  extrasSharePercent7d: number;
  extrasRevenue7d: number;
};

export default function AdminAnalyticsOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<OverviewResponse>("/admin/analytics/overview");
        setData(res);
      } catch (e) {
        setError(safeErrorMessage(e, "Не удалось загрузить аналитику. Попробуйте ещё раз."));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <BackButton href="/admin/orders" />
        <h1 className="text-xl font-semibold text-slate-800">Обзор</h1>
        <p className="text-sm text-slate-500">Загрузка…</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <BackButton href="/admin/orders" />
        <h1 className="text-xl font-semibold text-slate-800">Обзор</h1>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  const d = data!;
  const maxCount = Math.max(1, ...(d.ordersLast7Days?.map((x) => x.count) ?? [0]));
  const maxRevenue = Math.max(1, ...(d.ordersLast7Days?.map((x) => x.revenue) ?? [0]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Обзор (CEO)</h1>
        <BackButton href="/admin/orders" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card title="Заказы сегодня" value={d.ordersToday ?? 0} />
        <Card title="Выручка сегодня" value={`${d.revenueToday ?? 0} ₽`} />
        <Card title="Средний чек (7 дн.)" value={`${d.avgCheck7d ?? 0} ₽`} />
        <Card title="Заказы за 7 дней" value={d.totalOrders7d ?? 0} />
        <Card
          title="Доставки с допами (7 дн.)"
          value={`${d.extrasSharePercent7d ?? 0}% / ${d.extrasRevenue7d ?? 0} ₽`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card title="Всего пользователей" value={d.totalUsers ?? 0} />
        <Card title="Новые пользователи (7 дн.)" value={d.newUsers7d ?? 0} />
        <Card title="Активные покупатели (30 дн.)" value={d.activeBuyers30d ?? 0} />
        <Card
          title="Повторные покупатели (30 дн.)"
          value={`${d.repeatBuyers30dPercent ?? 0}%`}
        />
        <Card title="Заказы компаний сегодня" value={d.companyOrdersToday ?? 0} />
      </div>

      {d.ordersTodayBySlot && Object.keys(d.ordersTodayBySlot).length > 0 && (
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Заказы сегодня по слотам</h2>
          <ul className="flex flex-wrap gap-2">
            {Object.entries(d.ordersTodayBySlot).map(([slot, count]) => (
              <li key={slot} className="rounded-lg bg-brand-surface px-3 py-1 text-sm">
                <span className="font-medium text-slate-800">{slot}</span>: {count}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Заказы за 7 дней</h2>
          <div className="flex items-end gap-1 h-24">
            {(d.ordersLast7Days ?? []).map((day) => (
              <div
                key={day.date}
                className="flex-1 rounded-t bg-brand-deep/80 min-h-[2px]"
                style={{ height: `${(day.count / maxCount) * 100}%` }}
                title={`${day.date}: ${day.count}`}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500">
            {(d.ordersLast7Days ?? []).map((day) => (
              <span key={day.date}>{day.date.slice(5)}</span>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Выручка за 7 дней</h2>
          <div className="flex items-end gap-1 h-24">
            {(d.ordersLast7Days ?? []).map((day) => (
              <div
                key={day.date}
                className="flex-1 rounded-t bg-brand-accent/80 min-h-[2px]"
                style={{ height: `${(day.revenue / maxRevenue) * 100}%` }}
                title={`${day.date}: ${day.revenue} ₽`}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500">
            {(d.ordersLast7Days ?? []).map((day) => (
              <span key={day.date}>{day.date.slice(5)}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Заказы по источнику (7 дн.)</h2>
        <ul className="space-y-1 text-sm">
          {d.ordersBySource7d && Object.entries(d.ordersBySource7d).length > 0 ? (
            Object.entries(d.ordersBySource7d).map(([src, count]) => (
              <li key={src} className="flex justify-between">
                <span className="text-slate-600">{src}</span>
                <span className="font-medium">{count}</span>
              </li>
            ))
          ) : (
            <li className="text-slate-500">Нет данных</li>
          )}
        </ul>
      </div>

      <Link
        href="/admin/analytics/campaigns"
        className="inline-block text-sm font-medium text-brand-deep hover:underline"
      >
        Сводка кампаний →
      </Link>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
      <div className="text-xs font-medium text-slate-500">{title}</div>
      <div className="mt-1 text-lg font-semibold text-slate-800">{value}</div>
    </div>
  );
}
