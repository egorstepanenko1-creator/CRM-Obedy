/**
 * API error types and normalisation.
 * Single place for error codes and user-facing messages.
 */

import { DOMAIN } from "../domainConfig";

export type ApiErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "MENU_NOT_PUBLISHED"
  | "SLOT_FULL"
  | "SLOT_FROZEN"
  | "ORDERS_CLOSED"
  | "MIN_ORDER_NOT_REACHED"
  | "ORDER_VERSION_CONFLICT"
  | "VALIDATION_ERROR"
  | "UNKNOWN";

export class ApiError extends Error {
  code: ApiErrorCode;
  status?: number;
  /** Server error code when status 4xx (e.g. MIN_ORDER_NOT_REACHED). */
  apiCode?: string;

  constructor(message: string, code: ApiErrorCode, status?: number, apiCode?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.apiCode = apiCode;
  }
}

/** Contract: non-2xx responses return JSON { code, message }. Legacy: { error: { code, message } }. */
export interface ErrorBody {
  code?: string;
  message?: string;
  ok?: boolean;
  error?: { code?: string; message?: string };
}

function getDefaultMessages(): Record<string, string> {
  return {
    MENU_NOT_FOUND: "Меню на выбранную дату не опубликовано.",
    SLOT_FULL: "Этот слот доставки заполнен. Выберите другой.",
    SLOT_FROZEN: "Приём заказов на этот слот закрыт.",
    ORDERS_CLOSED: "Заказы на завтра закрыты.",
    MIN_ORDER_NOT_REACHED: `Минимальная сумма заказа — ${DOMAIN.MIN_ORDER_TOTAL} ₽.`,
    ORDER_VERSION_CONFLICT: "Заказ обновлён другим админом. Обновите список.",
    VALIDATION_ERROR: "Проверьте введённые данные.",
  };
}

export function normalizeApiError(res: Response, body: ErrorBody): ApiError {
  const code = body?.code ?? body?.error?.code ?? "";
  const messages = getDefaultMessages();
  const msg = body?.message ?? body?.error?.message ?? messages[code] ?? `Ошибка ${res.status}`;

  if (res.status === 404 || code === "MENU_NOT_FOUND") {
    return new ApiError(msg, "MENU_NOT_PUBLISHED", res.status, code || undefined);
  }
  if (res.status === 409 || code === "SLOT_FULL") {
    return new ApiError(msg, "SLOT_FULL", res.status, code || undefined);
  }
  if (res.status === 400 && code === "SLOT_FROZEN") {
    return new ApiError(msg, "SLOT_FROZEN", res.status, code || undefined);
  }
  if (res.status === 400 && code === "ORDERS_CLOSED") {
    return new ApiError(msg, "ORDERS_CLOSED", res.status, code || undefined);
  }
  if (res.status === 400 && code === "MIN_ORDER_NOT_REACHED") {
    return new ApiError(msg, "MIN_ORDER_NOT_REACHED", res.status, code || undefined);
  }
  if (res.status === 409 && code === "ORDER_VERSION_CONFLICT") {
    return new ApiError(msg, "ORDER_VERSION_CONFLICT", res.status, code || undefined);
  }
  if (res.status === 400) {
    return new ApiError(msg, "VALIDATION_ERROR", res.status, code || undefined);
  }
  return new ApiError(msg, "UNKNOWN", res.status, code || undefined);
}
