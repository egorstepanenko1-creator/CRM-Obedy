"use client";

import { useEffect, useState } from "react";
import { getApiBaseUrl } from "./publicApi";

const CLIENT_TOKEN_KEY = "client_token";

export function getClientToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CLIENT_TOKEN_KEY);
}

export function setClientToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLIENT_TOKEN_KEY, token);
}

export function clearClientToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CLIENT_TOKEN_KEY);
}

export function useClientAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = getClientToken();
    setToken(t);
    setLoading(false);
  }, []);

  return { token, loading, setToken };
}

export async function clientLoginWithPhone(phone: string, code: string): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/auth/verify-code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, code }),
  });

  if (!res.ok) {
    throw new Error("Неверный код или телефон");
  }

  const data = (await res.json()) as { token: string; user: { role: string } };
  // Для клиента разрешаем любую роль, но ожидаем CLIENT.
  setClientToken(data.token);
}

