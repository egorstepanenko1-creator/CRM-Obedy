/**
 * Unified API client — single entry point for all HTTP to backend.
 * Handles base URL, timeout, retry for GET, optional auth (customer or admin).
 * No business logic; no mock (mock stays in callers for now).
 */

import { ApiError, normalizeApiError, type ErrorBody } from "./errors";

const DEFAULT_TIMEOUT_MS = 15000;
const RETRY_GET_MAX = 2;
const RETRY_BACKOFF_MS = 500;

export type AuthKind = "customer" | "admin" | null;

function getBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  return url;
}

function getAuthHeader(kind: AuthKind): Record<string, string> {
  if (typeof window === "undefined" || !kind) return {};
  const key = kind === "admin" ? "admin_token" : "client_token";
  const token = window.localStorage.getItem(key);
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    if ((e as Error).name === "AbortError") {
      throw new ApiError("Превышено время ожидания. Проверьте подключение.", "TIMEOUT");
    }
    throw new ApiError(
      "Сервер недоступен. Попробуйте позже или оформите заказ в чат-боте MAX.",
      "NETWORK_ERROR"
    );
  }
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_GET_MAX; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, RETRY_BACKOFF_MS * Math.pow(2, attempt - 1)));
    }
    try {
      return await fetchWithTimeout(url, options, timeoutMs);
    } catch (e) {
      lastErr = e;
      if (e instanceof ApiError && e.code === "TIMEOUT") continue;
      throw e;
    }
  }
  throw lastErr;
}

export interface RequestOptions {
  path: string;
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: AuthKind;
  /** Skip retry (e.g. for POST). */
  noRetry?: boolean;
  timeoutMs?: number;
}

export async function request<T>(options: RequestOptions): Promise<T> {
  const base = getBaseUrl();
  if (!base) {
    throw new ApiError("Сервер недоступен. Укажите NEXT_PUBLIC_API_BASE_URL.", "NETWORK_ERROR");
  }

  const url = base.replace(/\/$/, "") + (options.path.startsWith("/") ? options.path : "/" + options.path);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...getAuthHeader(options.auth ?? null),
  };

  const init: RequestInit = {
    method: options.method,
    headers,
    ...(options.body !== undefined && { body: JSON.stringify(options.body) }),
  };

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const res =
    options.method === "GET" && !options.noRetry
      ? await fetchWithRetry(url, init, timeoutMs)
      : await fetchWithTimeout(url, init, timeoutMs);

  if (!res.ok) {
    let body: ErrorBody = {};
    try {
      body = (await res.json()) as ErrorBody;
    } catch {
      // ignore
    }
    throw normalizeApiError(res, body);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export { getBaseUrl, ApiError };
export type { ApiErrorCode, ErrorBody } from "./errors";
