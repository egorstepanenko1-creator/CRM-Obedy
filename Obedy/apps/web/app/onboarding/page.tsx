"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { getClientToken } from "../../lib/clientAuth";
import { getCities, getSlotsUI, getMenuUI, updateProfile, submitOnboardingQuiz, submitEitherOr } from "../../lib/publicApi";
import { getDateKey } from "../../lib/format";

type Step = "profile" | "quiz" | "either-or" | "done";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("profile");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quizGoal, setQuizGoal] = useState("");
  const [eitherOrRound, setEitherOrRound] = useState(0);
  const [eitherOrDishes, setEitherOrDishes] = useState<{ id: string; name: string }[]>([]);
  const [cityId, setCityId] = useState("");

  useEffect(() => {
    if (!getClientToken()) router.replace("/");
  }, [router]);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await updateProfile({ name: name.trim() || undefined, defaultAddress: address.trim() || undefined });
      setStep("quiz");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setLoading(false);
    }
  };

  const handleQuizSkip = () => setStep("either-or");
  const handleQuizSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitOnboardingQuiz({ goal: quizGoal || undefined });
      setStep("either-or");
    } catch {
      setStep("either-or");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (step !== "either-or") return;
    let cancelled = false;
    (async () => {
      try {
        const citiesRes = await getCities();
        const cities = citiesRes?.cities ?? [];
        const cid = cities[0]?.id ?? "";
        if (!cid || cancelled) return;
        setCityId(cid);
        const date = getDateKey(new Date());
        const slots = await getSlotsUI(cid, date);
        const slotId = slots[0]?.id ?? "";
        if (!slotId) return;
        const menu = await getMenuUI(cid, slotId, date);
        if (!menu?.categories || cancelled) return;
        const all = [
          ...(menu.categories.SOUP ?? []),
          ...(menu.categories.MAIN ?? []),
          ...(menu.categories.SALAD ?? []),
          ...(menu.categories.EXTRA ?? []),
        ].map((d) => ({ id: d.id, name: d.name }));
        setEitherOrDishes(all.filter((d) => d.id));
      } catch {
        setEitherOrDishes([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [step]);

  const handleEitherOrPick = async (chosenId: string, leftId: string, rightId: string) => {
    if (!cityId) return;
    try {
      await submitEitherOr({
        cityId,
        leftDishId: leftId,
        rightDishId: rightId,
        chosenDishId: chosenId,
      });
    } catch {
      // ignore
    }
    if (eitherOrRound >= 4) {
      setStep("done");
    } else {
      setEitherOrRound((r) => r + 1);
    }
  };

  const handleEitherOrSkip = () => {
    setStep("done");
  };

  if (step === "done") {
    return (
      <AppShell title="Готово" screen="menu" backHref="/menu">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Спасибо. Теперь можно заказать обед.</p>
            <Button asChild className="mt-4">
              <Link href="/menu">Перейти в меню</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title="Расскажите о себе" screen="menu" backHref="/">
      <div className="space-y-6 pb-8">
        {error && (
          <Card className="border-destructive/50">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {step === "profile" && (
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Имя</label>
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Как к вам обращаться"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Адрес доставки</label>
                  <Input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Город, улица, дом, квартира"
                  />
                </div>
                <Button type="submit" disabled={loading} className="h-11">
                  {loading ? "Сохранение…" : "Далее"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "quiz" && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Короткий тест (необязательно)</p>
              <form onSubmit={handleQuizSubmit} className="mt-4 flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Цель питания</label>
                  <select
                    value={quizGoal}
                    onChange={(e) => setQuizGoal(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                  >
                    <option value="">— Выберите —</option>
                    <option value="balance">Баланс</option>
                    <option value="slim">Похудение</option>
                    <option value="mass">Набор</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={handleQuizSkip} className="h-11 flex-1">
                    Пропустить
                  </Button>
                  <Button type="submit" disabled={loading} className="h-11 flex-1">
                    Далее
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "either-or" && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                Выберите блюдо в каждой паре ({eitherOrRound + 1} из 5)
              </p>
              {eitherOrDishes.length >= 2 && eitherOrRound < 5 && (() => {
                const shuffled = [...eitherOrDishes].sort(() => Math.random() - 0.5);
                const left = shuffled[0]!;
                const right = shuffled[1]!;
                return (
                  <div className="mt-4 flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 h-auto py-4 text-sm font-medium"
                      onClick={() => handleEitherOrPick(left.id, left.id, right.id)}
                    >
                      {left.name}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 h-auto py-4 text-sm font-medium"
                      onClick={() => handleEitherOrPick(right.id, left.id, right.id)}
                    >
                      {right.name}
                    </Button>
                  </div>
                );
              })()}
              <Button type="button" variant="outline" className="mt-4 w-full h-11" onClick={handleEitherOrSkip}>
                Пропустить
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
