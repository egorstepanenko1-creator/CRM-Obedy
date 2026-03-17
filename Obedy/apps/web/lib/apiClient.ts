/**
 * Admin API client — uses unified lib/api with auth: "admin".
 */

import { request, getBaseUrl } from "./api";

export const getApiBaseUrl = getBaseUrl;
export const getApiBaseUrlForAdmin = getBaseUrl;

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("admin_token");
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("admin_token", token);
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET") as "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  let body: unknown;
  try {
    body = options.body != null && typeof options.body === "string" ? JSON.parse(options.body) : undefined;
  } catch {
    body = undefined;
  }
  try {
    return await request<T>({
      path: path.startsWith("/") ? path : `/${path}`,
      method,
      body,
      auth: "admin",
    });
  } catch (e: unknown) {
    if (typeof window !== "undefined" && e && typeof e === "object" && "status" in e && (e as { status?: number }).status === 401) {
      window.localStorage.removeItem("admin_token");
      window.location.href = "/admin/login";
    }
    throw e;
  }
}

