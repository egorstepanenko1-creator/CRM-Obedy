"use client";

import { Suspense, FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { UI_TEXT } from "../../lib/i18n";
import { BrandLogo } from "../../components/brand/BrandLogo";
import { PhoneInputRU, normalizePhoneRU } from "../../components/forms/PhoneInputRU";
import { requestCode, verifyCode, MOCK_CLIENT_TOKEN, USE_MOCK } from "../../lib/publicApi";
import { setClientToken } from "../../lib/clientAuth";
import { PublicApiError } from "../../lib/publicApi";
import { DEV_LOGIN_ENABLED } from "../../lib/clientEnv";
import { devAccessEnabled, isDevTestPhone, DEV_TEST_CODE, DEV_TEST_PHONE_RAW } from "../../lib/devAccess";
import { toast } from "../../hooks/use-toast";

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/menu";

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [phoneDisplay, setPhoneDisplay] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalized = normalizePhoneRU(phone);
    if (normalized.replace(/\D/g, "").length < 11) {
      const msg = "Введите номер телефона";
      setError(msg);
      toast({ title: msg });
      return;
    }
    if (devAccessEnabled() && isDevTestPhone(normalized)) {
      setStep("code");
      return;
    }
    setLoading(true);
    try {
      await requestCode(normalized);
      setStep("code");
    } catch (err) {
      const msg =
        err instanceof PublicApiError ? err.message : "Не удалось отправить код. Попробуйте позже.";
      setError(msg);
      toast({ title: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalized = normalizePhoneRU(phone);
    const codeTrimmed = code.trim();
    const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";
    if (isDev && isDevTestPhone(normalized) && codeTrimmed === DEV_TEST_CODE) {
      setClientToken(MOCK_CLIENT_TOKEN);
      router.replace(next);
      return;
    }
    setLoading(true);
    try {
      const data = await verifyCode(phone, codeTrimmed);
      setClientToken(data.token);
      router.replace(next);
    } catch (err) {
      const msg =
        err instanceof PublicApiError ? err.message : "Неверный код. Попробуйте ещё раз.";
      setError(msg);
      toast({ title: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleDevTestUser = () => {
    setClientToken(MOCK_CLIENT_TOKEN);
    router.replace(next);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[480px] flex flex-col items-center gap-8">
        {/* 1. Brand block */}
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandLogo size={72} showText className="flex-col gap-2" />
          <p className="text-xs text-muted-foreground">
            Обеды на завтра. Заказ до 21:00.
          </p>
        </div>

        {/* 2. Login form */}
        <Card className="w-full">
          <CardContent className="p-5">
            {error && (
              <p className="mb-4 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            {step === "phone" && (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Телефон
                  </label>
                  <PhoneInputRU
                    value={phone}
                    onChange={(norm, _display) => { setPhone(norm); setPhoneDisplay(_display); }}
                    className="h-11"
                  />
                </div>
                <Button type="submit" disabled={loading} size="lg" className="w-full h-11 rounded-lg font-medium">
                  {loading ? "Отправка…" : "Продолжить"}
                </Button>
              </form>
            )}
            {step === "code" && (
              <form onSubmit={handleVerify} className="space-y-4">
                <p className="text-xs text-muted-foreground">Код отправлен на {phoneDisplay || phone}</p>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    {UI_TEXT.codeLabel}
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="0000"
                    required
                    className="h-11"
                  />
                  {typeof process !== "undefined" && process.env.NODE_ENV !== "production" && devAccessEnabled() && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Dev-доступ: {DEV_TEST_PHONE_RAW} / {DEV_TEST_CODE}
                    </p>
                  )}
                </div>
                <Button type="submit" disabled={loading} size="lg" className="w-full h-11 rounded-lg font-medium">
                  {loading ? "Вход…" : UI_TEXT.logIn}
                </Button>
                {typeof process !== "undefined" && process.env.NODE_ENV !== "production" && DEV_LOGIN_ENABLED && USE_MOCK && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleDevTestUser}
                  >
                    {UI_TEXT.devLoginTestUser}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => { setStep("phone"); setError(null); setCode(""); }}
                  className="w-full text-center text-xs text-muted-foreground underline"
                >
                  Изменить номер
                </button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* 3. Secondary nav + legal */}
        <div className="w-full max-w-[480px] space-y-3">
          <Button asChild variant="outline" className="w-full">
            <Link href="/menu">Перейти в меню без входа</Link>
          </Button>
          <p className="text-center text-xs text-muted-foreground max-w-[320px] mx-auto">
            {UI_TEXT.authLegal}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><p className="text-sm text-muted-foreground">Загрузка…</p></div>}>
      <AuthContent />
    </Suspense>
  );
}
