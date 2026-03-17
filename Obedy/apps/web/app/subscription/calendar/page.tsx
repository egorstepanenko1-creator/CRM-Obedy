"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "../../../components/layout/AppShell";
import { Card, CardContent } from "../../../components/ui/card";
import { DEFAULT_CITY_SLUG } from "../../../lib/clientEnv";
import { getCities, getMenuUI, getSlotsUI } from "../../../lib/publicApi";
import { getDateKey } from "../../../lib/format";

type DaySelection = {
  date: string;
  label: string;
  selected: boolean;
  menuSummary: string | null;
};

const STORAGE_KEY_PREFIX = "subscription_calendar_plan_";

function SubscriptionCalendarContent() {
  const searchParams = useSearchParams();
  const daysParam = parseInt(searchParams.get("days") ?? "5", 10);
  const planDays = Number.isFinite(daysParam) && daysParam > 0 ? daysParam : 5;

  const [cityId, setCityId] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState<DaySelection[]>([]);

  const storageKey = useMemo(() => `${STORAGE_KEY_PREFIX}${planDays}`, [planDays]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const citiesRes = await getCities();
        const cities = citiesRes.cities ?? [];
        if (!cities.length) {
          setError("Города не найдены");
          setLoading(false);
          return;
        }
        const preferred =
          cities.find((c: { name?: string }) => c.name?.toLowerCase().includes(DEFAULT_CITY_SLUG)) ?? cities[0];
        setCityId(preferred.id);

        const today = new Date();
        const initialDays: DaySelection[] = [];
        for (let i = 1; i <= planDays; i++) {
          const d = new Date(today);
          d.setDate(d.getDate() + i);
          const dateKey = getDateKey(d);
          const label = d.toLocaleDateString("ru-RU", {
            weekday: "long",
            day: "2-digit",
            month: "short",
          });
          initialDays.push({
            date: dateKey,
            label,
            selected: true,
            menuSummary: null,
          });
        }

        if (typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem(storageKey);
            if (raw) {
              const selectedDates = JSON.parse(raw) as string[];
              for (const day of initialDays) {
                day.selected = selectedDates.includes(day.date);
              }
            }
          } catch {
            // ignore
          }
        }

        setDays(initialDays);

        const slots = await getSlotsUI(preferred.id, initialDays[0]?.date);
        const defaultSlot =
          slots.find((s) => s.name.toLowerCase().includes("tomorrow")) ?? slots[0] ?? null;
        if (!defaultSlot) {
          setError("Слоты доставки не найдены");
          setLoading(false);
          return;
        }
        setSlotId(defaultSlot.id);

        const summaries: Record<string, string | null> = {};
        await Promise.all(
          initialDays.map(async (day) => {
            try {
              const menu = await getMenuUI(preferred.id, defaultSlot.id, day.date);
              if (!menu?.categories) {
                summaries[day.date] = null;
                return;
              }
              const soup = menu.categories.SOUP?.[0]?.name;
              const main = menu.categories.MAIN?.[0]?.name;
              const salad = menu.categories.SALAD?.[0]?.name;
              const parts = [
                soup && `Суп: ${soup}`,
                main && `Горячее: ${main}`,
                salad && `Салат: ${salad}`,
              ].filter(Boolean);
              summaries[day.date] =
                parts.length > 0 ? parts.join(" • ") : "Меню ещё не опубликовано";
            } catch {
              summaries[day.date] = null;
            }
          })
        );

        setDays((prev) =>
          prev.map((d) => ({
            ...d,
            menuSummary: summaries[d.date] ?? d.menuSummary ?? "Меню ещё не опубликовано",
          }))
        );
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить календарь подписки"
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [planDays, storageKey]);

  const toggleDay = (date: string) => {
    setDays((prev) => {
      const next = prev.map((d) =>
        d.date === date ? { ...d, selected: !d.selected } : d
      );
      if (typeof window !== "undefined") {
        const selectedDates = next.filter((d) => d.selected).map((d) => d.date);
        window.localStorage.setItem(storageKey, JSON.stringify(selectedDates));
      }
      return next;
    });
  };

  const selectedCount = days.filter((d) => d.selected).length;

  return (
    <AppShell title="Календарь подписки" screen="subscribe" backHref="/subscription">
      <div className="space-y-6 pb-8">
        <p className="text-sm text-muted-foreground">
          Выберите дни, в которые вы хотите получать обеды. Настройки пока сохраняются только на этом устройстве.
        </p>

        {loading && <p className="text-sm text-muted-foreground">Загрузка меню…</p>}
        {error && (
          <Card className="border-destructive/50">
            <CardContent className="p-5">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {!loading && !error && (
          <div className="space-y-3">
            {days.map((day) => (
              <label
                key={day.date}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-input bg-card p-3 hover:bg-muted/50"
              >
                <input
                  type="checkbox"
                  checked={day.selected}
                  onChange={() => toggleDay(day.date)}
                  className="mt-1 h-4 w-4 rounded border-input"
                />
                <div className="space-y-1">
                  <div className="text-sm font-semibold">{day.label}</div>
                  <div className="text-xs text-muted-foreground">{day.date}</div>
                  <div className="text-sm text-muted-foreground">
                    {day.menuSummary ?? "Меню ещё не опубликовано"}
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}

        <Card>
          <CardContent className="p-5">
            <div className="flex justify-between text-sm">
              <span>Выбрано дней</span>
              <span className="font-semibold">{selectedCount}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Приоритет подписки будет использоваться позже, чтобы не терять ваши заказы при высокой загрузке слотов.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default function SubscriptionCalendarPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Календарь подписки" screen="subscribe" backHref="/subscription">
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        </AppShell>
      }
    >
      <SubscriptionCalendarContent />
    </Suspense>
  );
}
