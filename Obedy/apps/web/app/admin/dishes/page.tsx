"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type Dish = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  weightGrams: number | null;
  calories: number | null;
  isActive: boolean;
  recipe?: {
    id: string;
    instructions: string | null;
    ingredients: { ingredientName: string; unit: string; quantityPerPortion: number }[];
  };
};

export default function AdminDishesPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCalories, setDraftCalories] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ ok: boolean; dishes: Dish[] }>("/admin/dishes");
      setDishes(res.dishes ?? []);
      setDraftCalories((prev) => {
        const next = { ...prev };
        (res.dishes ?? []).forEach((d) => {
          next[d.id] = d.calories != null ? String(d.calories) : "";
        });
        return next;
      });
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить блюда. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveCalories = async (dish: Dish) => {
    const raw = draftCalories[dish.id] ?? "";
    const value = raw.trim() === "" ? null : Math.max(0, parseInt(raw, 10));
    if (value !== null && isNaN(value)) return;
    setSavingId(dish.id);
    try {
      await apiFetch<{ ok: boolean }>(`/admin/dishes/${dish.id}`, {
        method: "PATCH",
        body: JSON.stringify({ calories: value }),
      });
      setDishes((prev) =>
        prev.map((d) => (d.id === dish.id ? { ...d, calories: value } : d))
      );
      setEditingId(null);
    } catch {
      setError("Не удалось сохранить калории");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">Блюда и калории</h1>
          <BackButton href="/admin/orders" />
        </div>
        <p className="text-sm text-slate-500">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Блюда и калории</h1>
        <BackButton href="/admin/orders" />
      </div>
      <p className="text-xs text-slate-600">
        Редактирование калорийности. Ингредиенты рецепта отображаются для справки.
      </p>
      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-brand-soft bg-white shadow-soft">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-brand-soft bg-brand-surface">
              <th className="px-4 py-3 font-semibold text-slate-800">Блюдо</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Категория</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Вес (г)</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Ккал</th>
              <th className="px-4 py-3 font-semibold text-slate-800">Рецепт</th>
              <th className="px-4 py-3 font-semibold text-slate-800" />
            </tr>
          </thead>
          <tbody>
            {dishes.map((d) => (
              <tr key={d.id} className="border-b border-brand-soft/50">
                <td className="px-4 py-2 font-medium text-slate-800">{d.name}</td>
                <td className="px-4 py-2 text-slate-600">{d.category}</td>
                <td className="px-4 py-2 text-slate-600">{d.weightGrams ?? "—"}</td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    min={0}
                    value={draftCalories[d.id] ?? ""}
                    onChange={(e) =>
                      setDraftCalories((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    onFocus={() => setEditingId(d.id)}
                    placeholder="—"
                    className="w-20 rounded-lg border border-brand-soft px-2 py-1 text-sm"
                  />
                </td>
                <td className="max-w-[200px] px-4 py-2 text-xs text-slate-500">
                  {d.recipe?.ingredients?.length
                    ? d.recipe.ingredients.map((i) => `${i.ingredientName} ${i.quantityPerPortion}${i.unit}`).join(", ")
                    : "—"}
                </td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => saveCalories(d)}
                    disabled={savingId === d.id}
                    className="rounded-lg bg-brand-deep px-3 py-1 text-xs font-medium text-white hover:bg-brand-accent disabled:opacity-70"
                  >
                    {savingId === d.id ? "Сохранение…" : "Сохранить"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
