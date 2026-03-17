import rateLimit from 'express-rate-limit';

const defaultHandler = (_req: any, res: any): void => {
  res.status(429).json({
    ok: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests',
    },
  });
};

const createLimiter = (options: { windowMs: number; max: number }) =>
  rateLimit({
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: defaultHandler,
  });

export const authRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
});

const fiveMin = 5 * 60 * 1000;

/** Fallback for integration routes without a dedicated limit */
export const integrationRateLimiter = createLimiter({
  windowMs: fiveMin,
  max: 60,
});

/** VK message_new — 120/5min to allow ~24/min peak */
export const vkMessageRateLimiter = createLimiter({
  windowMs: fiveMin,
  max: 120,
});

/** VK comment_new — 120/5min */
export const vkCommentRateLimiter = createLimiter({
  windowMs: fiveMin,
  max: 120,
});

/** Events pull/ack — 60/5min each */
export const eventsRateLimiter = createLimiter({
  windowMs: fiveMin,
  max: 60,
});

/** Campaigns (sleeping emit, etc.) — 30/5min */
export const campaignsRateLimiter = createLimiter({
  windowMs: fiveMin,
  max: 30,
});

// Public customer-facing rate limits
// POST /public/orders: 5/min and 20/10min burst per IP
export const orderRateLimiterShort = createLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
});

export const orderRateLimiterBurst = createLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20,
});

// POST /public/subscription-lead: 5/min per IP
export const subscriptionLeadRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 5,
});

// Auth SMS flow
// POST /auth/request-code: 3/min per IP
export const authRequestCodeRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 3,
});

// POST /auth/verify-code: 10/min per IP
export const authVerifyCodeRateLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 10,
});

export const meRateLimiter = createLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
});

