import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { securityHeaders } from './middlewares/securityHeaders';
import { requestIdMiddleware } from './middlewares/requestId';
import { httpLogger } from './config/logger';
import { authenticateOptional } from './middlewares/auth';
import { errorHandler } from './middlewares/errorHandler';
import { integrationRateLimiter } from './middlewares/rateLimit';
import { authRouter } from './modules/auth/auth.routes';
import { publicRouter } from './modules/public/public.routes';
import { adminOrdersRouter } from './modules/orders/orders.routes';
import { adminCustomersRouter } from './modules/customers/customers.routes';
import { adminAnalyticsRouter } from './modules/analytics/analytics.routes';
import { adminCompaniesRouter } from './modules/companies/companies.routes';
import { adminConversationsRouter } from './modules/conversations/conversations.routes';
import { adminDishesRouter } from './modules/dishes/dishes.routes';
import { adminMenuDayRouter } from './modules/menuDay/menuDay.routes';
import { adminPromosRouter } from './modules/promos/promos.routes';
import { adminPushTemplatesRouter } from './modules/pushTemplates/pushTemplates.routes';
import { adminProductionRouter } from './modules/production/production.routes';
import { adminNotificationsRouter } from './modules/notifications/notifications.routes';
import { adminSegmentsRouter } from './modules/segments/segments.routes';
import { adminSuppliersRouter } from './modules/suppliers/suppliers.routes';
import { automationRouter } from './modules/automation/automation.routes';
import { exportsRouter } from './modules/exports/exports.routes';
import { integrationsRouter } from './modules/integrations/integrations.routes';
import { meRouter } from './modules/me/me.routes';
import { prisma } from './prisma/client';

const app = express();

// Trust proxy if behind load balancer / reverse proxy
app.set('trust proxy', 1);

// Request ID for correlation
app.use(requestIdMiddleware);

// Security headers
app.use(securityHeaders());

// CORS
const allowedOrigins = env.WEB_ORIGIN ? env.WEB_ORIGIN.split(',').map((o) => o.trim()) : [];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      if (env.NODE_ENV !== 'production') {
        return callback(null, true);
      }

      if (allowedOrigins.length === 0) {
        return callback(null, false);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  }),
);

// Body parsers with explicit limits
app.use(express.json({ limit: '100kb' }));
app.use(
  express.urlencoded({
    extended: true,
    limit: '50kb',
  }),
);

app.use(cookieParser());

// HTTP logging
app.use(httpLogger());

// Optional auth for all requests (controllers can require)
app.use(authenticateOptional);

// Health and version endpoints
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

app.get('/version', (_req, res) => {
  res.json({
    version: env.APP_VERSION,
    env: env.NODE_ENV,
  });
});

// Routes
app.use('/auth', authRouter);
app.use('/public', publicRouter);
app.use('/me', meRouter);
app.use('/admin', adminOrdersRouter);
app.use('/admin', adminCustomersRouter);
app.use('/admin', adminAnalyticsRouter);
app.use('/admin', adminCompaniesRouter);
app.use('/admin', adminConversationsRouter);
app.use('/admin', adminDishesRouter);
app.use('/admin', adminMenuDayRouter);
app.use('/admin', adminPromosRouter);
app.use('/admin', adminPushTemplatesRouter);
app.use('/admin', adminProductionRouter);
app.use('/admin', adminNotificationsRouter);
app.use('/admin', adminSegmentsRouter);
app.use('/admin', adminSuppliersRouter);
app.use('/automation', automationRouter);
app.use('/exports', exportsRouter);
app.use('/integrations', integrationsRouter);

// Centralized error handler (must be last)
app.use(errorHandler);

export { app };

