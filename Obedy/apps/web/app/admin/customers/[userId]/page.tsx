"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "../../../../lib/apiClient";
import { safeErrorMessage } from "../../../../lib/adminSafeError";

type Order = {
  id: string;
  status: string;
  totalPrice: number;
  deliveryDate: string;
  createdAt: string;
};

type CustomerDetail = {
  id: string;
  phone: string;
  role: string;
  profile: {
    name: string | null;
    source: string;
    tags: string[];
    comment: string | null;
    lastOrderDate: string | null;
    ordersCount: number;
    totalSpent: number;
    avgOrderValue: number;
  } | null;
  recentOrders: Order[];
};

export default function AdminCustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [nudgeLoading, setNudgeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; customer: CustomerDetail }>(
        `/admin/customers/${userId}`
      );
      setCustomer(res.customer);
      setComment(res.customer.profile?.comment ?? "");
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить клиента. Попробуйте ещё раз."));
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const saveComment = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/customers/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ comment }),
      });
      await load();
    } catch {
      setError("Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  };

  const addTag = async (tag: string) => {
    if (!customer) return;
    try {
      await apiFetch(`/admin/customers/${userId}/tags/add`, {
        method: "POST",
        body: JSON.stringify({ tag }),
      });
      await load();
    } catch {
      setError("Не удалось добавить тег");
    }
  };

  const removeTag = async (tag: string) => {
    if (!customer) return;
    try {
      await apiFetch(`/admin/customers/${userId}/tags/remove`, {
        method: "POST",
        body: JSON.stringify({ tag }),
      });
      await load();
    } catch {
      setError("Не удалось удалить тег");
    }
  };

  const handleNudge = async () => {
    setNudgeLoading(true);
    try {
      await apiFetch(`/admin/customers/${userId}/nudge`, {
        method: "POST",
        body: JSON.stringify({}),
      });
    } catch {
      setError("Не удалось отправить событие");
    } finally {
      setNudgeLoading(false);
    }
  };

  if (!userId) return null;
  if (error && !customer) {
    return (
      <div className="space-y-2">
        <Link href="/admin/customers" className="text-sm text-brand-deep">
          ← К списку клиентов
        </Link>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }
  if (!customer) return <div className="text-sm text-slate-500">Загрузка…</div>;

  const p = customer.profile;
  const tags = p?.tags ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/admin/customers" className="text-sm font-medium text-brand-deep">
          ← Клиенты
        </Link>
      </div>

      <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="text-xs text-slate-500">Телефон</span>
            <p className="font-mono text-sm">{customer.phone}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Имя</span>
            <p className="text-sm">{p?.name ?? "—"}</p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Источник</span>
            <p>
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs">
                {p?.source ?? "—"}
              </span>
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500">Заказов / Потрачено</span>
            <p className="text-sm">
              {p?.ordersCount ?? 0} / {p?.totalSpent ?? 0} ₽
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
        <div className="mb-2 text-sm font-semibold text-slate-700">Теги</div>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800"
            >
              {t}
              <button
                type="button"
                onClick={() => removeTag(t)}
                className="ml-0.5 rounded hover:bg-amber-200"
                aria-label={`Удалить ${t}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => addTag("VIP")}
            disabled={tags.includes("VIP")}
            className="rounded-full bg-brand-deep px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            Сделать VIP
          </button>
          <button
            type="button"
            onClick={() => addTag("LOST")}
            disabled={tags.includes("LOST")}
            className="rounded-full bg-slate-500 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
          >
            Пометить LOST
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
        <div className="mb-2 text-sm font-semibold text-slate-700">Комментарий</div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          className="w-full rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={saveComment}
          disabled={saving}
          className="mt-2 rounded-xl bg-brand-deep px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? "…" : "Сохранить"}
        </button>
      </div>

      <div className="rounded-2xl border border-brand-soft bg-white p-4 shadow-soft">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700">Последние заказы</span>
          <button
            type="button"
            onClick={handleNudge}
            disabled={nudgeLoading}
            className="rounded-xl bg-brand-success/90 px-3 py-1.5 text-xs font-semibold text-white"
          >
            {nudgeLoading ? "…" : "Отправить событие в n8n"}
          </button>
        </div>
        {customer.recentOrders?.length ? (
          <ul className="space-y-1 text-sm">
            {customer.recentOrders.map((o) => (
              <li key={o.id} className="flex justify-between">
                <span>
                  {new Date(o.deliveryDate).toLocaleDateString("ru-RU")} — {o.totalPrice} ₽
                </span>
                <span
                  className={
                    o.status === "DELIVERED"
                      ? "text-green-600"
                      : o.status === "CANCELLED"
                        ? "text-slate-500"
                        : "text-amber-600"
                  }
                >
                  {o.status === "NEW"
                    ? "Новый"
                    : o.status === "CONFIRMED"
                      ? "Подтверждён"
                      : o.status === "DELIVERED"
                        ? "Доставлен"
                        : o.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Нет заказов</p>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
    </div>
  );
}
