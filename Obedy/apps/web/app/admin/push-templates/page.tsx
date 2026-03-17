"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type PushTemplate = {
  id: string;
  code: string;
  title: string;
  body: string;
  isActive: boolean;
  createdAt: string;
};

export default function AdminPushTemplatesPage() {
  const [templates, setTemplates] = useState<PushTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ title: "", body: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; templates: PushTemplate[] }>("/admin/push-templates");
      setTemplates(res.templates ?? []);
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить шаблоны. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = (t: PushTemplate) => {
    setEditingId(t.id);
    setEditForm({ title: t.title, body: t.body });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/push-templates/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({ title: editForm.title.trim(), body: editForm.body.trim() }),
      });
      await load();
      setEditingId(null);
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось сохранить. Попробуйте ещё раз."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (t: PushTemplate) => {
    setSaving(true);
    try {
      await apiFetch(`/admin/push-templates/${t.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !t.isActive }),
      });
      await load();
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось обновить. Попробуйте ещё раз."));
    } finally {
      setSaving(false);
    }
  };

  if (loading && templates.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">Шаблоны пуш-уведомлений</h1>
          <BackButton href="/admin" />
        </div>
        <p className="text-sm text-slate-500">Загрузка...</p>
      </div>
    );
  }

  if (error && templates.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">Шаблоны пуш-уведомлений</h1>
          <BackButton href="/admin" />
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-medium text-white"
        >
          Повторить
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Шаблоны пуш-уведомлений</h1>
        <BackButton href="/admin" />
      </div>
      <p className="text-sm text-slate-600">
        Тексты для будущих пушей и сообщений. Реальная отправка пока не подключена.
      </p>

      <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-brand-soft bg-slate-50">
              <th className="px-4 py-3 font-semibold text-slate-800">Код</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Заголовок</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Текст</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Активен</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Действия</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id} className="border-b border-brand-soft/50 last:border-0">
                <td className="px-4 py-2 font-mono text-slate-700">{t.code}</td>
                <td className="px-4 py-2 text-slate-800">
                  {editingId === t.id ? (
                    <input
                      value={editForm.title}
                      onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                      className="w-full rounded border border-brand-soft px-2 py-1 text-sm"
                    />
                  ) : (
                    t.title
                  )}
                </td>
                <td className="max-w-xs px-4 py-2 text-slate-700">
                  {editingId === t.id ? (
                    <input
                      value={editForm.body}
                      onChange={(e) => setEditForm((f) => ({ ...f, body: e.target.value }))}
                      className="w-full rounded border border-brand-soft px-2 py-1 text-sm"
                    />
                  ) : (
                    <span className="line-clamp-2">{t.body}</span>
                  )}
                </td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => void toggleActive(t)}
                    disabled={saving}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${t.isActive ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`}
                  >
                    {t.isActive ? "Да" : "Нет"}
                  </button>
                </td>
                <td className="px-4 py-2">
                  {editingId === t.id ? (
                    <span className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void saveEdit()}
                        disabled={saving}
                        className="text-brand-deep text-sm font-medium"
                      >
                        Сохранить
                      </button>
                      <button type="button" onClick={cancelEdit} className="text-slate-500 text-sm">
                        Отмена
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="text-brand-deep text-sm font-medium"
                    >
                      Изменить
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
