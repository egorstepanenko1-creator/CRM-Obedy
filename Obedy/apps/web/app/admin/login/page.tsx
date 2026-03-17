"use client";

import { FormEvent, useState } from "react";
import { getApiBaseUrl, setAuthToken } from "../../../lib/apiClient";
import { loginWithPhone } from "../../../lib/auth";
import { DevBanner } from "../../../components/DevBanner";
import { BackButton } from "../../../components/BackButton";
import { devAccessEnabled, isDevTestPhone, DEV_TEST_PHONE_RAW, DEV_TEST_CODE } from "../../../lib/devAccess";

const isDevBypassPhone = (v: string) => /^0+$/.test(v.replace(/\D/g, "")) || v.trim() === "0" || v.replace(/\D/g, "") === "70";

const AUTH_REQUEST_TIMEOUT_MS = 15000;

/** fetch с таймаутом, чтобы не подвисать при недоступном API. */
async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = AUTH_REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    if ((e as Error)?.name === "AbortError") {
      throw new Error("Превышено время ожидания. Проверьте подключение к API.");
    }
    throw e;
  }
}

/** Сообщения об ошибках для пользователя: без stack trace и технического текста. */
function toUserMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.length > 120 || msg.includes("\n") || msg.includes(" at ")) {
    return "Не удалось войти. Проверьте код и попробуйте снова.";
  }
  const known: Record<string, string> = {
    "Dev bypass недоступен": "Сервис временно недоступен. Попробуйте позже.",
    "Не админ": "Недостаточно прав для входа в админку.",
    "Неверный код": "Неверный код. Проверьте SMS и попробуйте снова.",
    "Invalid code or phone": "Неверный код или номер телефона.",
    "User is not an admin": "Недостаточно прав для входа в админку.",
    "Failed to fetch": "Не удалось подключиться. Проверьте интернет и адрес API.",
    "Превышено время ожидания. Проверьте подключение к API.": "Превышено время ожидания. Проверьте подключение к API.",
  };
  return known[msg] ?? msg;
}

export default function AdminLoginPage() {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (devAccessEnabled() && isDevTestPhone(phone)) {
      setStep("code");
      return;
    }
    setLoading(true);
    try {
      if (isDevBypassPhone(phone)) {
        const res = await fetchWithTimeout(`${getApiBaseUrl()}/auth/dev-bypass`, { method: "POST" });
        if (!res.ok) throw new Error("Dev bypass недоступен");
        const data = (await res.json()) as { token: string; user: { role: string } };
        if (data.user?.role !== "ADMIN") throw new Error("Не админ");
        setAuthToken(data.token);
        window.location.href = "/admin/orders";
        return;
      }
      await fetchWithTimeout(`${getApiBaseUrl()}/auth/request-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      setStep("code");
    } catch (err: unknown) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const codeTrimmed = code.trim();
    if (devAccessEnabled() && isDevTestPhone(phone) && codeTrimmed === DEV_TEST_CODE) {
      setLoading(true);
      try {
        const res = await fetchWithTimeout(`${getApiBaseUrl()}/auth/dev-bypass`, { method: "POST" });
        if (!res.ok) throw new Error("Dev bypass недоступен");
        const data = (await res.json()) as { token: string; user?: { role: string } };
        if (data.user?.role !== "ADMIN") throw new Error("Не админ");
        setAuthToken(data.token);
        window.location.href = "/admin/dashboard";
        return;
      } catch (err: unknown) {
        setError(toUserMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      await loginWithPhone(phone, codeTrimmed);
      window.location.href = "/admin/orders";
    } catch (err: unknown) {
      setError(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative max-w-md mx-auto space-y-6 px-4">
      <div className="absolute right-0 top-0">
        <BackButton href="/" />
      </div>
      <DevBanner />
      <div className="rounded-2xl bg-brand-surface p-6 shadow-soft">
        <h1 className="mb-2 text-xl font-semibold text-slate-800">Вход</h1>
        <p className="mb-4 text-sm text-slate-600">
          Введите номер телефона. Мы отправим проверочный код.
        </p>
        {devAccessEnabled() && (
          <>
            <p className="mb-3 text-xs text-slate-500">
              Dev-доступ: {DEV_TEST_PHONE_RAW} / {DEV_TEST_CODE}
            </p>
            <div className="mb-4">
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  setLoading(true);
                  try {
                    const res = await fetch(`${getApiBaseUrl()}/auth/dev-bypass`, { method: "POST" });
                    if (!res.ok) throw new Error("Dev bypass недоступен");
                    const data = (await res.json()) as { token?: string; user?: { role?: string } };
                    if (data.user?.role !== "ADMIN") throw new Error("Не админ");
                    if (data.token) setAuthToken(data.token);
                    window.location.href = "/admin/dashboard";
                  } catch (err: unknown) {
                    setError(toUserMessage(err));
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-70"
              >
                {loading ? "Вход…" : "Dev login"}
              </button>
            </div>
          </>
        )}

        {error && (
          <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
        )}

        {step === "phone" && (
          <form onSubmit={requestCode} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Телефон
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm outline-none focus:border-brand-deep focus:ring-2 focus:ring-brand-accent"
                placeholder="+7..."
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-brand-deep px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-accent disabled:opacity-70"
            >
              {loading ? "Отправка..." : "Отправить код"}
            </button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={submitCode} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Код из SMS
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm outline-none focus:border-brand-deep focus:ring-2 focus:ring-brand-accent"
                placeholder="123456"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center rounded-xl bg-brand-deep px-4 py-2 text-sm font-semibold text-white shadow-soft hover:bg-brand-accent disabled:opacity-70"
            >
              {loading ? "Вход..." : "Войти"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

