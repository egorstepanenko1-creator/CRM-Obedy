"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../../../lib/apiClient";
import { safeErrorMessage } from "../../../../lib/adminSafeError";

type CampaignsSummary = {
  ok: boolean;
  sleeping7EmittedToday: number;
  emittedLast7Days: number;
  returnedLast7Days: number;
  conversionPercent: number | null;
  returnedRevenueLast7Days: number;
  period: { from: string; to: string };
};

export default function AdminCampaignsPage() {
  const [data, setData] = useState<CampaignsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiFetch<CampaignsSummary>("/admin/analytics/campaigns");
        setData(res);
      } catch (e) {
        setError(safeErrorMessage(e, "Не удалось загрузить кампании. Попробуйте ещё раз."));
      }
    };
    load();
  }, []);

  if (error && !data) {
    return (
      <div className="space-y-2">
        <Link href="/admin/customers" className="text-sm text-brand-deep">
          ← Клиенты
        </Link>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  if (!data) return <div className="text-sm text-slate-500">Загрузка…</div>;

  const conversionStr =
    data.conversionPercent != null ? `${data.conversionPercent.toFixed(1)}%` : "—";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/admin/customers" className="text-sm font-medium text-brand-deep">
          ← Клиенты
        </Link>
      </div>

      <h1 className="text-xl font-semibold text-slate-800">Сводка кампаний</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <div className="text-xs font-medium uppercase text-slate-500">
            Sleeping 7 · сегодня (emitted)
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-800">
            {data.sleeping7EmittedToday}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <div className="text-xs font-medium uppercase text-slate-500">
            Emitted за 7 дней
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-800">
            {data.emittedLast7Days}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <div className="text-xs font-medium uppercase text-slate-500">
            Вернулись (7 дн.)
          </div>
          <div className="mt-1 text-2xl font-bold text-brand-success">
            {data.returnedLast7Days}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <div className="text-xs font-medium uppercase text-slate-500">
            Конверсия (emitted 7д / returned 7д)
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-800">{conversionStr}</div>
        </div>
        <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
          <div className="text-xs font-medium uppercase text-slate-500">
            Выручка после реактивации (7 дн.)
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-800">
            {data.returnedRevenueLast7Days} ₽
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Период: {new Date(data.period.from).toLocaleDateString("ru-RU")} —{" "}
        {new Date(data.period.to).toLocaleDateString("ru-RU")}. Конверсия: один и тот же
        интервал 7 дней (emitted vs returned). Выручка — только заказы после даты события
        CUSTOMER_REACTIVATED (без искажения от постоянного тега).
      </p>
    </div>
  );
}
