/**
 * Centralized dev/test credentials and access control.
 * Bypass must NEVER work in production (defense in depth).
 */

export const DEV_TEST_PHONE_RAW = "9821005974";
export const DEV_TEST_CODE = "0000";

/** Normalize phone to digits only for comparison. */
function normalizeDigits(input: string): string {
  return (input || "").replace(/\D/g, "");
}

/**
 * Returns true if the input phone (after normalization) matches the dev test phone.
 * Accepts 9821005974, 89821005974, +79821005974, 8 982 100-59-74, etc.
 */
export function isDevTestPhone(input: string): boolean {
  const digits = normalizeDigits(input);
  if (digits === DEV_TEST_PHONE_RAW) return true;
  if (digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8")) && digits.slice(-10) === DEV_TEST_PHONE_RAW) return true;
  if (digits.length === 10 && digits === DEV_TEST_PHONE_RAW) return true;
  return false;
}

/**
 * Dev access (customer + admin bypass) is enabled only when:
 * - Not production build (NODE_ENV !== "production")
 * - AND either NEXT_PUBLIC_DEV_LOGIN=true or NEXT_PUBLIC_USE_MOCK=true
 */
export function devAccessEnabled(): boolean {
  if (typeof process === "undefined" || process.env.NODE_ENV === "production") return false;
  return process.env.NEXT_PUBLIC_DEV_LOGIN === "true" || process.env.NEXT_PUBLIC_USE_MOCK === "true";
}
