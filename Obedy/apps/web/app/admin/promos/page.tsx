"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type Promo = {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  isActive: boolean;
  position: number;
  startDate?: string;
  endDate?: string;
  createdAt: string;
};

export default function AdminPromosPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    imageUrl: "",
    linkUrl: "",
    isActive: true,
    position: 0,
    startDate: "",
    endDate: "",
  });
  const [saving, setSaving] = useState(false);

  const loadPromos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; promos: Promo[] }>("/admin/promos");
      setPromos(res.promos ?? []);
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить акции. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPromos();
  }, [loadPromos]);

  const openCreate = () => {
    setForm({
      title: "",
      description: "",
      imageUrl: "",
      linkUrl: "",
      isActive: true,
      position: promos.length,
      startDate: "",
      endDate: "",
    });
    setEditingId(null);
    setModal("create");
  };

  const openEdit = (p: Promo) => {
    setForm({
      title: p.title,
      description: p.description ?? "",
      imageUrl: p.imageUrl ?? "",
      linkUrl: p.linkUrl ?? "",
      isActive: p.isActive,
      position: p.position,
      startDate: p.startDate ?? "",
      endDate: p.endDate ?? "",
    });
    setEditingId(p.id);
    setModal("edit");
  };

  const closeModal = () => {
    setModal(null);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (modal === "create") {
        await apiFetch("/admin/promos", {
          method: "POST",
          body: JSON.stringify({
            title: form.title.trim(),
            description: form.description.trim() || undefined,
            imageUrl: form.imageUrl.trim() || undefined,
            linkUrl: form.linkUrl.trim() || undefined,
            isActive: form.isActive,
            position: form.position,
            startDate: form.startDate || undefined,
            endDate: form.endDate || undefined,
          }),
        });
      } else if (editingId) {
        await apiFetch(`/admin/promos/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: form.title.trim(),
            description: form.description.trim() || null,
            imageUrl: form.imageUrl.trim() || null,
            linkUrl: form.linkUrl.trim() || null,
            isActive: form.isActive,
            position: form.position,
            startDate: form.startDate || null,
            endDate: form.endDate || null,
          }),
        });
      }
      closeModal();
      await loadPromos();
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось сохранить. Попробуйте ещё раз."));
    } finally {
      setSaving(false);
    }
  };

  const disableBanner = async (id: string) => {
    const p = promos.find((x) => x.id === id);
    if (!p) return;
    try {
      await apiFetch(`/admin/promos/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: false }),
      });
      await loadPromos();
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось обновить баннер."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Акции (баннеры)</h1>
        <BackButton />
      </div>

      <div className="rounded-2xl bg-brand-surface p-4 shadow-soft">
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={openCreate}
            className="h-11 rounded-xl bg-brand-deep px-4 text-sm font-semibold text-white hover:bg-brand-accent"
          >
            Создать баннер
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
            <button type="button" onClick={loadPromos} className="ml-2 underline">Повторить</button>
          </div>
        )}

        {loading ? (
          <div className="text-sm text-slate-500">Загрузка...</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-brand-soft">
                <th className="py-2 font-semibold text-slate-800">Изображение</th>
                <th className="py-2 font-semibold text-slate-800">Название</th>
                <th className="py-2 font-semibold text-slate-800 text-center">Активен</th>
                <th className="py-2 font-semibold text-slate-800">Начало</th>
                <th className="py-2 font-semibold text-slate-800">Конец</th>
                <th className="py-2 font-semibold text-slate-800 text-center">Позиция</th>
                <th className="py-2 font-semibold text-slate-800">Действия</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.id} className="border-b border-brand-soft/50">
                  <td className="py-2">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="" className="h-12 w-20 rounded object-cover" />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-2 font-medium text-slate-800">{p.title}</td>
                  <td className="py-2 text-center">
                    <span className={p.isActive ? "text-green-700" : "text-slate-500"}>
                      {p.isActive ? "Да" : "Нет"}
                    </span>
                  </td>
                  <td className="py-2 text-slate-600">{p.startDate ?? "—"}</td>
                  <td className="py-2 text-slate-600">{p.endDate ?? "—"}</td>
                  <td className="py-2 text-center text-slate-600">{p.position}</td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="mr-2 text-brand-deep hover:underline"
                    >
                      Изменить
                    </button>
                    {p.isActive && (
                      <button
                        type="button"
                        onClick={() => disableBanner(p.id)}
                        className="text-red-600 hover:underline"
                      >
                        Отключить
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && promos.length === 0 && (
          <div className="py-8 text-center text-slate-500">Нет баннеров. Создайте первый.</div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              {modal === "create" ? "Новый баннер" : "Редактировать баннер"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">Название *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-brand-soft px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Описание</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-brand-soft px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">URL изображения</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-brand-soft px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Ссылка (опционально)</label>
                <input
                  type="url"
                  value={form.linkUrl}
                  onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-brand-soft px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Позиция</label>
                  <input
                    type="number"
                    min={0}
                    value={form.position}
                    onChange={(e) => setForm((f) => ({ ...f, position: parseInt(e.target.value, 10) || 0 }))}
                    className="mt-1 w-20 rounded-xl border border-brand-soft px-2 py-1 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    className="rounded border-brand-soft"
                  />
                  <span className="text-sm text-slate-700">Активен</span>
                </label>
              </div>
              <div className="flex gap-3">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                  className="rounded-xl border border-brand-soft px-2 py-1 text-sm"
                />
                <span className="self-center text-slate-500">—</span>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                  className="rounded-xl border border-brand-soft px-2 py-1 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-brand-soft bg-white px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving || !form.title.trim()}
                  className="h-11 rounded-xl bg-brand-deep px-4 text-sm font-semibold text-white hover:bg-brand-accent disabled:opacity-50"
                >
                  {saving ? "Сохранение..." : "Сохранить"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
