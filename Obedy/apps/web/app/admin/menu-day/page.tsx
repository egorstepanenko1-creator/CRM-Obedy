"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../../../lib/apiClient";
import { BackButton } from "../../../components/BackButton";
import { safeErrorMessage, displayCityName } from "../../../lib/adminSafeError";

type MenuDayItem = {
  id: string;
  dishId: string;
  dishName: string;
  photoUrl?: string | null;
  price: number;
  position: number;
  isAvailable: boolean;
  isStopped?: boolean;
  maxQty: number | null;
};

type DishOption = {
  id: string;
  name: string;
  category: "SOUP" | "MAIN" | "SALAD" | "EXTRA";
  price: number;
  isActive: boolean;
};

type MenuDayResponse = {
  ok: boolean;
  menuDay?: {
    id: string;
    cityId: string;
    date: string;
    byCategory: {
      SOUP: MenuDayItem[];
      MAIN: MenuDayItem[];
      SALAD: MenuDayItem[];
      EXTRA: MenuDayItem[];
    };
  };
};

const CAT_LABELS: Record<string, string> = {
  SOUP: "Супы",
  MAIN: "Горячее",
  SALAD: "Салаты",
  EXTRA: "Напитки / Доп",
};

function getDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AdminMenuDayPage() {
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [cityId, setCityId] = useState("");
  const [date, setDate] = useState(() => getDateKey(new Date()));
  const [menuDay, setMenuDay] = useState<MenuDayResponse["menuDay"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<
    Record<string, { price: number; position: number; isAvailable: boolean; isStopped: boolean }>
  >({});
  const [photoUrlDraft, setPhotoUrlDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingPhotoId, setSavingPhotoId] = useState<string | null>(null);
  const [dishOptions, setDishOptions] = useState<DishOption[]>([]);
  const [newItemDraft, setNewItemDraft] = useState<Record<string, string>>({});

  const loadCities = useCallback(async () => {
    try {
      const res = await apiFetch<{ cities: { id: string; name: string }[] }>("/public/cities");
      const list = res.cities ?? [];
      setCities(list);
      if (list.length > 0 && !cityId) setCityId(list[0].id);
    } catch {
      setError("Не удалось загрузить города");
    }
  }, [cityId]);

  const loadMenuDay = useCallback(async () => {
    if (!cityId || !date) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<MenuDayResponse>(
        `/admin/menu-day?cityId=${encodeURIComponent(cityId)}&date=${encodeURIComponent(date)}`
      );
      setMenuDay(res.menuDay ?? null);
      const nextDraft: Record<
        string,
        { price: number; position: number; isAvailable: boolean; isStopped: boolean }
      > = {};
      if (res.menuDay?.byCategory) {
        for (const cat of Object.keys(res.menuDay.byCategory)) {
          const items = (res.menuDay.byCategory as Record<string, MenuDayItem[]>)[cat] ?? [];
          for (const i of items) {
            nextDraft[i.id] = { price: i.price, position: i.position, isAvailable: i.isAvailable, isStopped: i.isStopped ?? false };
          }
        }
      }
      setDraft(nextDraft);
    } catch (e) {
      setError(safeErrorMessage(e, "Не удалось загрузить меню дня. Попробуйте ещё раз."));
    } finally {
      setLoading(false);
    }
  }, [cityId, date]);

  const loadDishes = useCallback(async () => {
    try {
      const res = await apiFetch<{ ok: boolean; dishes: DishOption[] }>("/admin/dishes");
      setDishOptions((res.dishes ?? []).filter((d) => d.isActive));
    } catch {
      // ignore, селект просто будет пустым
    }
  }, []);

  useEffect(() => {
    void loadCities();
  }, [loadCities]);

  useEffect(() => {
    void loadMenuDay();
  }, [loadMenuDay]);

  useEffect(() => {
    void loadDishes();
  }, [loadDishes]);

  const saveDishPhoto = async (dishId: string, url: string) => {
    setSavingPhotoId(dishId);
    try {
      await apiFetch(`/admin/dishes/${dishId}`, {
        method: "PATCH",
        body: JSON.stringify({ photoUrl: url.trim() || null }),
      });
      setMenuDay((prev) => {
        if (!prev) return prev;
        const byCat = { ...prev.byCategory };
        for (const cat of Object.keys(byCat)) {
          const list = (byCat as Record<string, MenuDayItem[]>)[cat];
          const idx = list.findIndex((x) => x.dishId === dishId);
          if (idx >= 0) {
            (byCat as Record<string, MenuDayItem[]>)[cat] = list.map((x) =>
              x.dishId === dishId ? { ...x, photoUrl: url.trim() || null } : x
            );
            break;
          }
        }
        return { ...prev, byCategory: byCat };
      });
    } catch {
      setError("Не удалось сохранить URL изображения");
    } finally {
      setSavingPhotoId(null);
    }
  };

  const saveItem = async (item: MenuDayItem) => {
    const d = draft[item.id];
    if (!d) return;
    setSavingId(item.id);
    try {
      await apiFetch<{ ok: boolean }>(`/admin/menu-day/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          price: d.price,
          position: d.position,
          isAvailable: d.isAvailable,
          isStopped: d.isStopped,
        }),
      });
      setMenuDay((prev) => {
        if (!prev) return prev;
        const byCat = { ...prev.byCategory };
        for (const cat of Object.keys(byCat)) {
          const list = (byCat as Record<string, MenuDayItem[]>)[cat];
          const idx = list.findIndex((x) => x.id === item.id);
          if (idx >= 0) {
            (byCat as Record<string, MenuDayItem[]>)[cat] = list.map((x) =>
              x.id === item.id ? { ...x, ...d } : x
            );
            break;
          }
        }
        return { ...prev, byCategory: byCat };
      });
    } catch {
      setError("Не удалось сохранить");
    } finally {
      setSavingId(null);
    }
  };

  const replaceDish = async (item: MenuDayItem, newDishId: string) => {
    if (!menuDay) return;
    if (!newDishId || newDishId === item.dishId) return;
    const dish = dishOptions.find((d) => d.id === newDishId);
    const current = draft[item.id] ?? {
      price: item.price,
      position: item.position,
      isAvailable: item.isAvailable,
      isStopped: item.isStopped ?? false,
    };
    setSavingId(item.id);
    try {
      await apiFetch<{ ok: boolean }>(`/admin/menu-day/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          dishId: newDishId,
          price: dish?.price ?? current.price,
        }),
      });
      setMenuDay((prev) => {
        if (!prev) return prev;
        const byCat = { ...prev.byCategory };
        for (const cat of Object.keys(byCat)) {
          const list = (byCat as Record<string, MenuDayItem[]>)[cat] ?? [];
          (byCat as Record<string, MenuDayItem[]>)[cat] = list.map((x) =>
            x.id === item.id
              ? {
                  ...x,
                  dishId: newDishId,
                  dishName: dish?.name ?? x.dishName,
                  price: dish?.price ?? x.price,
                }
              : x
          );
        }
        return { ...prev, byCategory: byCat };
      });
      setDraft((prev) => ({
        ...prev,
        [item.id]: {
          ...current,
          price: dish?.price ?? current.price,
        },
      }));
    } catch {
      setError("Не удалось заменить блюдо");
    } finally {
      setSavingId(null);
    }
  };

  const deleteItem = async (item: MenuDayItem, category: string) => {
    setSavingId(item.id);
    try {
      await apiFetch<{ ok: boolean }>(`/admin/menu-day/items/${item.id}`, {
        method: "DELETE",
      });
      setMenuDay((prev) => {
        if (!prev) return prev;
        const byCat = { ...prev.byCategory };
        const list = (byCat as Record<string, MenuDayItem[]>)[category] ?? [];
        (byCat as Record<string, MenuDayItem[]>)[category] = list.filter((x) => x.id !== item.id);
        return { ...prev, byCategory: byCat };
      });
      setDraft((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } catch {
      setError("Не удалось удалить позицию");
    } finally {
      setSavingId(null);
    }
  };

  const addItem = async (category: "SOUP" | "MAIN" | "SALAD" | "EXTRA") => {
    if (!menuDay) return;
    const dishId = newItemDraft[category] ?? "";
    if (!dishId) return;
    const dish = dishOptions.find((d) => d.id === dishId && d.category === category);
    if (!dish) return;
    const items = (menuDay.byCategory[category] ?? []) as MenuDayItem[];
    const position = items.length > 0 ? Math.max(...items.map((i) => i.position)) + 1 : 0;
    setSavingId(`new-${category}`);
    try {
      const res = await apiFetch<{
        ok: boolean;
        item: {
          id: string;
          menuDayId: string;
          dishId: string;
          dishName: string;
          price: number;
          position: number;
          isAvailable: boolean;
          isStopped?: boolean;
          maxQty: number | null;
        };
      }>("/admin/menu-day/items", {
        method: "POST",
        body: JSON.stringify({
          menuDayId: menuDay.id,
          dishId,
          price: dish.price,
          position,
        }),
      });
      const newItem = res.item;
      setMenuDay((prev) => {
        if (!prev) return prev;
        const byCat = { ...prev.byCategory };
        const list = (byCat as Record<string, MenuDayItem[]>)[category] ?? [];
        (byCat as Record<string, MenuDayItem[]>)[category] = [
          ...list,
          {
            id: newItem.id,
            dishId: newItem.dishId,
            dishName: newItem.dishName,
            photoUrl: undefined,
            price: newItem.price,
            position: newItem.position,
            isAvailable: newItem.isAvailable,
            isStopped: newItem.isStopped,
            maxQty: newItem.maxQty,
          },
        ];
        return { ...prev, byCategory: byCat };
      });
      setDraft((prev) => ({
        ...prev,
        [newItem.id]: {
          price: newItem.price,
          position: newItem.position,
          isAvailable: newItem.isAvailable,
          isStopped: newItem.isStopped ?? false,
        },
      }));
      setNewItemDraft((prev) => ({ ...prev, [category]: "" }));
    } catch {
      setError("Не удалось добавить блюдо");
    } finally {
      setSavingId(null);
    }
  };

  if (!menuDay && !loading && cityId && date) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-800">Редактор меню дня</h1>
          <BackButton href="/admin/dishes" />
        </div>
        <p className="text-sm text-slate-600">Меню на выбранную дату не найдено или не создано.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-slate-800">Редактор меню дня</h1>
        <BackButton href="/admin/dishes" />
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-brand-soft bg-brand-surface p-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-700">Город</span>
          <select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            className="rounded-lg border border-brand-soft bg-white px-2 py-1.5 text-sm"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>{displayCityName(c.name)}</option>
            ))}
          </select>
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
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}

      {loading && <p className="text-sm text-slate-500">Загрузка...</p>}

      {menuDay && !loading && (
        <div className="space-y-6">
          {(Object.keys(menuDay.byCategory) as (keyof typeof menuDay.byCategory)[]).map((cat) => {
            const raw = (menuDay.byCategory[cat] ?? []) as MenuDayItem[];
            const byPosition = raw.slice().sort((a, b) => a.position - b.position);
            const seen = new Set<string>();
            const items = byPosition.filter((item) => {
              if (seen.has(item.dishId)) return false;
              seen.add(item.dishId);
              return true;
            });
            const optionsForCat = dishOptions.filter((d) => d.category === cat);
            if (items.length === 0 && optionsForCat.length === 0) return null;
            return (
              <section key={cat} className="rounded-xl border border-brand-soft bg-white p-4">
                <h2 className="mb-3 text-sm font-semibold uppercase text-slate-600">
                  {CAT_LABELS[cat] ?? cat}
                </h2>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-brand-soft">
                      <th className="py-2 font-medium text-slate-800">Изображение</th>
                      <th className="py-2 font-medium text-slate-800">Блюдо</th>
                      <th className="py-2 font-medium text-slate-800">Цена</th>
                      <th className="py-2 font-medium text-slate-800">Позиция</th>
                      <th className="py-2 font-medium text-slate-800">Включено</th>
                      <th className="py-2 font-medium text-slate-800">Стоп</th>
                      <th className="py-2 font-medium text-slate-800"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const d =
                        draft[item.id] ??
                        {
                          price: item.price,
                          position: item.position,
                          isAvailable: item.isAvailable,
                          isStopped: item.isStopped ?? false,
                        };
                      const photoVal = photoUrlDraft[item.dishId] ?? item.photoUrl ?? "";
                      const savingPhoto = savingPhotoId === item.dishId;
                      return (
                        <tr key={item.id} className="border-b border-brand-soft/50">
                          <td className="py-2">
                            <div className="flex items-center gap-2">
                              {item.photoUrl || photoVal ? (
                                <img
                                  src={item.photoUrl || photoVal || ""}
                                  alt=""
                                  className="h-10 w-10 rounded object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = "none";
                                  }}
                                />
                              ) : (
                                <div
                                  className="flex h-10 w-10 items-center justify-center rounded bg-slate-200 text-slate-400"
                                  title="Нет изображения"
                                >
                                  —
                                </div>
                              )}
                              <input
                                type="url"
                                placeholder="URL изображения"
                                value={photoVal}
                                onChange={(e) =>
                                  setPhotoUrlDraft((p) => ({
                                    ...p,
                                    [item.dishId]: e.target.value,
                                  }))
                                }
                                onBlur={() => {
                                  if (photoVal !== (item.photoUrl ?? ""))
                                    void saveDishPhoto(item.dishId, photoVal);
                                }}
                                className="w-32 rounded border border-brand-soft px-1 py-0.5 text-xs"
                                disabled={savingPhoto}
                              />
                            </div>
                          </td>
                          <td className="py-2 font-medium text-slate-800">
                            <div className="flex flex-col gap-1">
                              <span>{item.dishName}</span>
                              {optionsForCat.length > 0 && (
                                <select
                                  value={item.dishId}
                                  onChange={(e) => replaceDish(item, e.target.value)}
                                  className="max-w-xs rounded border border-brand-soft px-2 py-1 text-xs"
                                >
                                  {optionsForCat.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </td>
                          <td className="py-2">
                            <input
                              type="number"
                              min={0}
                              value={d.price}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...d,
                                    price: Math.max(0, parseInt(e.target.value, 10) || 0),
                                  },
                                }))
                              }
                              className="w-20 rounded border border-brand-soft px-2 py-1"
                            />
                          </td>
                          <td className="py-2">
                            <input
                              type="number"
                              min={0}
                              value={d.position}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...d,
                                    position: Math.max(
                                      0,
                                      parseInt(e.target.value, 10) || 0
                                    ),
                                  },
                                }))
                              }
                              className="w-16 rounded border border-brand-soft px-2 py-1"
                            />
                          </td>
                          <td className="py-2">
                            <label className="flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={d.isAvailable}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, isAvailable: e.target.checked },
                                  }))
                                }
                              />
                              <span className="text-xs">{d.isAvailable ? "Да" : "Нет"}</span>
                            </label>
                          </td>
                          <td className="py-2">
                            <label className="flex items-center gap-1">
                              <input
                                type="checkbox"
                                checked={d.isStopped}
                                onChange={(e) =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, isStopped: e.target.checked },
                                  }))
                                }
                              />
                              <span className="text-xs">{d.isStopped ? "Стоп" : "—"}</span>
                            </label>
                          </td>
                          <td className="py-2 space-x-2">
                            <button
                              type="button"
                              onClick={() => saveItem(item)}
                              disabled={savingId === item.id}
                              className="rounded-lg bg-brand-deep px-3 py-1 text-xs font-medium text-white hover:bg-brand-accent disabled:opacity-70"
                            >
                              {savingId === item.id ? "Сохранение…" : "Сохранить"}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem(item, cat)}
                              disabled={savingId === item.id}
                              className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-70"
                            >
                              Убрать
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {optionsForCat.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <select
                      value={newItemDraft[cat] ?? ""}
                      onChange={(e) =>
                        setNewItemDraft((prev) => ({ ...prev, [cat]: e.target.value }))
                      }
                      className="w-full max-w-xs rounded border border-brand-soft px-2 py-1 text-sm"
                    >
                      <option value="">Добавить блюдо…</option>
                      {optionsForCat.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => addItem(cat)}
                      disabled={savingId === `new-${cat}` || !newItemDraft[cat]}
                      className="rounded-lg bg-brand-deep px-3 py-1 text-xs font-medium text-white hover:bg-brand-accent disabled:opacity-70"
                    >
                      Добавить
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
