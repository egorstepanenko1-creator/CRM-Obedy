/**
 * Delivery fee and threshold — re-export from domain config.
 * Single source of truth: lib/domainConfig.ts
 */

import { DOMAIN } from "./domainConfig";

export const DELIVERY_BASE_RUB = DOMAIN.DEFAULT_DELIVERY_FEE;
export const FREE_DELIVERY_THRESHOLD_RUB = DOMAIN.FREE_DELIVERY_THRESHOLD;
