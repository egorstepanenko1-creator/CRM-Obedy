/**
 * Domain configuration — single source of truth for business constants.
 * Backend enforces rules; frontend uses these only for display and validation hints.
 * Do NOT hardcode these values in components.
 */

export const DOMAIN = {
  /** Order close hour (local time); backend uses same rule. */
  ORDER_CLOSE_HOUR: 21,
  /** Free delivery threshold in RUB. */
  FREE_DELIVERY_THRESHOLD: 450,
  /** Default delivery fee in RUB when below threshold. */
  DEFAULT_DELIVERY_FEE: 50,
  /** Minimum order total in RUB (backend enforces). */
  MIN_ORDER_TOTAL: 300,
} as const;

export type DomainConfig = typeof DOMAIN;
