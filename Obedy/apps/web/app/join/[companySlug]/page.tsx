"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../../lib/publicApi";
import { AppShell } from "../../../components/layout/AppShell";
import { Button } from "../../../components/ui/button";
import { Card, CardContent } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { getClientToken, clientLoginWithPhone } from "../../../lib/clientAuth";
import { setCompanyContext } from "../../../lib/companyContext";

type CompanyInfo = {
  id: string;
  slug: string;
  name: string;
  cityName: string;
  billingModel: string;
  minOrdersForBonus: number;
  bonusPercent: number;
  companyPaysBaseAmount: number | null;
};

export default function JoinCompanyPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params.companySlug as string) ?? "";
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"info" | "phone" | "code">("info");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    fetch(`${getApiBaseUrl()}/public/companies/by-slug?slug=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.company) setCompany(data.company);
        else setError("Компания не найдена");
      })
      .catch(() => setError("Не удалось загрузить"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await fetch(`${getApiBaseUrl()}/auth/request-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      setStep("code");
    } catch {
      setError("Не удалось отправить код");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setSubmitting(true);
    setError(null);
    try {
      await clientLoginWithPhone(phone, code);
      const token = getClientToken();
      if (!token) throw new Error("Нет токена");
      const joinRes = await fetch(`${getApiBaseUrl()}/me/company/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ slug: company.slug }),
      });
      const joinData = await joinRes.json();
      if (!joinRes.ok) throw new Error(joinData?.error?.message ?? "Не удалось присоединиться");
      setCompanyContext({
        companyId: company.id,
        slug: company.slug,
        name: company.name,
        billingModel: company.billingModel,
      });
      router.push("/menu");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Не удалось присоединиться");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Присоединиться к компании" screen="menu" backHref="/menu">
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      </AppShell>
    );
  }

  if (error && !company) {
    return (
      <AppShell title="Присоединиться к компании" screen="menu" backHref="/menu">
        <Card className="border-destructive/50">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{error}</p>
            <Button asChild variant="outline" className="mt-4">
              <a href="/menu">Вернуться в меню</a>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (!company) return null;

  const billingLabel =
    company.billingModel === "COMPANY_PAY"
      ? "Компания оплачивает заказы"
      : company.billingModel === "MIXED"
        ? "Компания покрывает базовый обед; доплата за доп. позиции"
        : "Вы оплачиваете; компания получает бонусы после заказов";

  return (
    <AppShell title="Присоединиться к компании" screen="menu" backHref="/menu">
      <div className="space-y-6 pb-8">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold">{company.name}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{billingLabel}</p>

            {step === "info" && (
              <>
                <p className="mt-4 text-sm text-muted-foreground">
                  Войдите по номеру телефона, чтобы привязать аккаунт к компании. Затем вы сможете заказывать на условиях компании.
                </p>
                <Button type="button" className="mt-4 w-full h-11" onClick={() => setStep("phone")}>
                  Войти и присоединиться
                </Button>
              </>
            )}

            {(step === "phone" || step === "code") && (
              <>
                {error && (
                  <div className="mt-3 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                    {error}
                  </div>
                )}
                {step === "phone" && (
                  <form onSubmit={handleRequestCode} className="mt-4 space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-muted-foreground">Телефон</label>
                      <Input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 ..."
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submitting} className="w-full h-11">
                      {submitting ? "Отправка…" : "Отправить код"}
                    </Button>
                  </form>
                )}
                {step === "code" && (
                  <form onSubmit={handleVerifyAndJoin} className="mt-4 space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-muted-foreground">Код из SMS</label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="6 цифр"
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submitting} className="w-full h-11">
                      {submitting ? "Присоединение…" : "Подтвердить и присоединиться"}
                    </Button>
                  </form>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <p className="text-center">
          <a href="/menu" className="text-sm text-muted-foreground underline">
            Вернуться в меню
          </a>
        </p>
      </div>
    </AppShell>
  );
}
