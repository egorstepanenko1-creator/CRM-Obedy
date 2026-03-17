import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import {
  orderRateLimiterBurst,
  orderRateLimiterShort,
  subscriptionLeadRateLimiter,
} from '../../middlewares/rateLimit';
import { PublicCreateOrderSchema, PublicMenuQuerySchema, PublicSlotsQuerySchema, SubscriptionLeadSchema } from './public.dto';
import {
  createOrderHandler,
  getCitiesHandler,
  getMenuHandler,
  getPromosHandler,
  getSlotsHandler,
  subscriptionLeadHandler,
} from './public.controller';
import { getBySlugHandler } from '../companies/companies.controller';
import { CompanySlugQuerySchema } from '../companies/companies.dto';
import { registerDeviceHandler } from '../push/push.controller';
import { RegisterDeviceSchema } from '../push/push.dto';

export const publicRouter = Router();

publicRouter.get('/cities', getCitiesHandler);
publicRouter.get('/promos', getPromosHandler);
publicRouter.get('/slots', validate(PublicSlotsQuerySchema, 'query'), getSlotsHandler);
publicRouter.get('/menu', validate(PublicMenuQuerySchema, 'query'), getMenuHandler);
publicRouter.get('/companies/by-slug', validate(CompanySlugQuerySchema, 'query'), getBySlugHandler);

publicRouter.post(
  '/orders',
  orderRateLimiterShort,
  orderRateLimiterBurst,
  validate(PublicCreateOrderSchema),
  createOrderHandler,
);

publicRouter.post(
  '/subscription-lead',
  subscriptionLeadRateLimiter,
  validate(SubscriptionLeadSchema),
  subscriptionLeadHandler,
);

publicRouter.post('/push/register', validate(RegisterDeviceSchema), registerDeviceHandler);
