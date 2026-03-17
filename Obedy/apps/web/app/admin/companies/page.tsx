"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, getApiBaseUrl } from "../../../lib/apiClient";
import { safeErrorMessage, displayCityName } from "../../../lib/adminSafeError";

type Company = {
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
};

type CitiesResponse = { cities: { id: string; name: string }[] };
type CompaniesResponse = { ok: boolean; companies: Company[] };

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [cityId, setCityId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${getApiBaseUrl()}/public/cities`)
      .then((r) => r.json())
      .then((data: CitiesResponse) => setCities(data.cities || []))
      .catch(() => {});
  }, []);

  const loadCompanies = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (cityId) params.set("cityId", cityId);
      const res = await apiFetch<CompaniesResponse>(`/admin/companies?${params.toString()}`);
      setCompanies(res.companies);
    } catch (err: unknown) {
      setError(safeErrorMessage(err, "Не удалось загрузить компании. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, [cityId]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-800">Companies (B2B)</h1>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-brand-surface p-4 shadow-soft">
        <div>
          <label className="block text-xs text-slate-500">City</label>
          <select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          >
            <option value="">All</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {displayCityName(c.name)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
          <button type="button" onClick={loadCompanies} className="ml-2 underline">Повторить</button>
        </div>
      )}

      {loading ? (
        <p className="text-slate-500">Загрузка…</p>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-soft">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-brand-soft bg-brand-lightBg">
              <tr>
                <th className="px-4 py-2 font-medium text-slate-700">Name</th>
                <th className="px-4 py-2 font-medium text-slate-700">Slug</th>
                <th className="px-4 py-2 font-medium text-slate-700">City</th>
                <th className="px-4 py-2 font-medium text-slate-700">Billing</th>
                <th className="px-4 py-2 font-medium text-slate-700">Bonus</th>
                <th className="px-4 py-2 font-medium text-slate-700">Active</th>
                <th className="px-4 py-2 font-medium text-slate-700"></th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="border-b border-brand-soft/50">
                  <td className="px-4 py-2">{c.name}</td>
                  <td className="px-4 py-2 font-mono text-xs">{c.slug}</td>
                  <td className="px-4 py-2">{displayCityName(c.cityName ?? "")}</td>
                  <td className="px-4 py-2">{c.billingModel}</td>
                  <td className="px-4 py-2">
                    {c.minOrdersForBonus} ord / {c.bonusPercent}%
                  </td>
                  <td className="px-4 py-2">{c.isActive ? "Yes" : "No"}</td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/admin/companies/${c.id}`}
                      className="text-brand-deep underline"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {companies.length === 0 && (
            <p className="px-4 py-6 text-center text-slate-500">No companies</p>
          )}
        </div>
      )}
    </div>
  );
}
