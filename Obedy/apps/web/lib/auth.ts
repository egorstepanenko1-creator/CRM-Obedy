"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getApiBaseUrl, getAuthToken, setAuthToken } from "./apiClient";

export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const existing = getAuthToken();
    setToken(existing);
    setLoading(false);
  }, []);

  const logout = () => {
    setAuthToken("");
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("admin_token");
    }
    setToken(null);
    router.push("/");
  };

  return { token, loading, logout };
}

const AUTH_TIMEOUT_MS = 15000;

export async function loginWithPhone(phone: string, code: string): Promise<void> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${getApiBaseUrl()}/auth/verify-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(id);
    if ((e as Error)?.name === "AbortError") {
      throw new Error("Превышено время ожидания. Проверьте подключение к API.");
    }
    throw e;
  }
  clearTimeout(id);

  if (!res.ok) {
    throw new Error("Неверный код или номер телефона.");
  }

  const data = (await res.json()) as { token: string; user: { role: string } };
  if (data.user.role !== "ADMIN") {
    throw new Error("Недостаточно прав для входа в админку.");
  }

  setAuthToken(data.token);
}

