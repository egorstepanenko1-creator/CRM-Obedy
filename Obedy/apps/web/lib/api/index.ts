/**
 * Unified API — single entry point for all backend HTTP.
 * Use request() for low-level, or public.* for typed endpoints.
 */

export { request, getBaseUrl, ApiError } from "./client";
export type { RequestOptions, AuthKind, ApiErrorCode } from "./client";
export type { ErrorBody } from "./errors";
export * from "./public";
