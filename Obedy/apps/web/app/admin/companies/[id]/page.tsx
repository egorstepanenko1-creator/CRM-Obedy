"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "../../../../lib/apiClient";
import { safeErrorMessage } from "../../../../lib/adminSafeError";

type CompanyDetail = {
  id: string;
  slug: string;
  name: string;
  cityId: string;
  cityName: string;
  isActive: boolean;
  billingModel: string;
  minOrdersForBonus: number;
  bonusPercent: number;
  companyPaysBaseAmount: number | null;
  members: { id: string; userId: string; role: string; phone: string }[];
};

type LedgerEntry = {
  id: string;
  deliveryDate: string;
  slotId: string;
  cityId: string;
  ordersCount: number;
  totalRevenue: number;
  bonusEarned: number;
  createdAt: string;
};

type OrderEntry = {
  id: string;
  deliveryDate: string;
  slotName: string;
  cityName: string;
  customerName: string;
  status: string;
  totalPrice: number;
  companyCoveredAmount: number;
  employeePayAmount: number;
  companyBonusEligible: boolean;
  createdAt: string;
};

export default function AdminCompanyDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [ledgers, setLedgers] = useState<LedgerEntry[]>([]);
  const [orders, setOrders] = useState<OrderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invitePath, setInvitePath] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiFetch<{ ok: boolean; company: CompanyDetail }>(`/admin/companies/${id}`)
      .then((res) => setCompany(res.company))
      .catch((err) => setError(safeErrorMessage(err, "Не удалось загрузить компанию. Попробуйте ещё раз.")))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ ok: boolean; ledgers: LedgerEntry[] }>(`/admin/companies/${id}/ledger`)
      .then((res) => setLedgers(res.ledgers || []))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ ok: boolean; orders: OrderEntry[] }>(`/admin/companies/${id}/orders`)
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
  }, [id]);

  const handleInviteLink = async () => {
    try {
      const res = await apiFetch<{ ok: boolean; invitePath: string; slug: string }>(
        `/admin/companies/${id}/members/invite`,
        { method: "POST" }
      );
      const base = typeof window !== "undefined" ? window.location.origin : "";
      setInvitePath(`${base}${res.invitePath}`);
    } catch {
      setInvitePath("Error");
    }
  };

  if (loading || !company) {
    return (
      <div className="space-y-4">
        <Link href="/admin/companies" className="text-brand-deep underline">
          ← Companies
        </Link>
        {loading && <p className="text-slate-500">Загрузка…</p>}
        {error && (
          <p className="text-red-600">
            {error}
            <button type="button" onClick={load} className="ml-2 underline">Повторить</button>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/companies" className="text-brand-deep underline">
          ← Companies
        </Link>
      </div>

      <div className="rounded-2xl bg-brand-surface p-6 shadow-soft">
        <h1 className="text-xl font-semibold text-slate-800">{company.name}</h1>
        <p className="mt-1 font-mono text-sm text-slate-600">{company.slug}</p>
        <p className="mt-1 text-sm text-slate-500">{company.cityName}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-brand-soft px-2 py-0.5">Billing: {company.billingModel}</span>
          <span className="rounded-full bg-brand-soft px-2 py-0.5">
            Bonus: {company.minOrdersForBonus} orders → {company.bonusPercent}%
          </span>
          {company.companyPaysBaseAmount != null && (
            <span className="rounded-full bg-brand-soft px-2 py-0.5">
              Base: {company.companyPaysBaseAmount} ₽
            </span>
          )}
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={handleInviteLink}
            className="rounded-xl bg-brand-deep px-3 py-1.5 text-sm font-medium text-white"
          >
            Get invite link
          </button>
          {invitePath && (
            <p className="mt-2 break-all text-xs text-slate-600">
              {invitePath}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-brand-surface p-4 shadow-soft">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Ledger (last 7 days)</h2>
        {ledgers.length === 0 ? (
          <p className="text-sm text-slate-500">No ledger entries</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-soft">
                <th className="py-1 pr-2 font-medium">Date</th>
                <th className="py-1 pr-2 font-medium">Orders</th>
                <th className="py-1 pr-2 font-medium">Revenue</th>
                <th className="py-1 font-medium">Bonus</th>
              </tr>
            </thead>
            <tbody>
              {ledgers.slice(0, 7).map((l) => (
                <tr key={l.id} className="border-b border-brand-soft/50">
                  <td className="py-1 pr-2">{l.deliveryDate}</td>
                  <td className="py-1 pr-2">{l.ordersCount}</td>
                  <td className="py-1 pr-2">{l.totalRevenue} ₽</td>
                  <td className="py-1">{l.bonusEarned} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="rounded-2xl bg-brand-surface p-4 shadow-soft">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Recent orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">No orders</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-soft">
                <th className="py-1 pr-2 font-medium">Date</th>
                <th className="py-1 pr-2 font-medium">Customer</th>
                <th className="py-1 pr-2 font-medium">Total</th>
                <th className="py-1 pr-2 font-medium">Company / You</th>
                <th className="py-1 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 20).map((o) => (
                <tr key={o.id} className="border-b border-brand-soft/50">
                  <td className="py-1 pr-2">{o.deliveryDate}</td>
                  <td className="py-1 pr-2">{o.customerName}</td>
                  <td className="py-1 pr-2">{o.totalPrice} ₽</td>
                  <td className="py-1 pr-2">
                    {o.companyCoveredAmount} / {o.employeePayAmount} ₽
                  </td>
                  <td className="py-1">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {company.members?.length > 0 && (
        <div className="rounded-2xl bg-brand-surface p-4 shadow-soft">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Members</h2>
          <ul className="list-inside list-disc text-sm text-slate-600">
            {company.members.map((m) => (
              <li key={m.id}>
                {m.phone} ({m.role})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
