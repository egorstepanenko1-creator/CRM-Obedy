import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole, requireRoleAny } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import {
  AdminEventsQuerySchema,
  AdminKitchenLoadQuerySchema,
  AdminUpdateSlotSchema,
  KitchenPreparedBodySchema,
} from './orders.dto';
import {
  getAdminEventsHandler,
  getAdminOrdersHandler,
  getKitchenHandler,
  getKitchenDailyPlanHandler,
  getKitchenLoadHandler,
  getSlotsHandler,
  patchKitchenPreparedHandler,
  updateStatusHandler,
  updateSlotHandler,
} from './orders.controller';

export const adminOrdersRouter = Router();

adminOrdersRouter.use(requireAuth);

adminOrdersRouter.get('/orders', requireRole(UserRole.ADMIN), getAdminOrdersHandler);
adminOrdersRouter.get('/orders-kitchen', requireRole(UserRole.ADMIN), getKitchenHandler);
adminOrdersRouter.patch(
  '/kitchen/prepared',
  requireRole(UserRole.ADMIN),
  validate(KitchenPreparedBodySchema),
  patchKitchenPreparedHandler
);
adminOrdersRouter.get(
  '/kitchen/daily-plan',
  requireRoleAny([UserRole.ADMIN, UserRole.KITCHEN]),
  getKitchenDailyPlanHandler
);
adminOrdersRouter.get(
  '/kitchen/load',
  requireRole(UserRole.ADMIN),
  validate(AdminKitchenLoadQuerySchema, 'query'),
  getKitchenLoadHandler
);
adminOrdersRouter.patch('/orders/:id/status', requireRole(UserRole.ADMIN), updateStatusHandler);
adminOrdersRouter.get('/slots', requireRole(UserRole.ADMIN), getSlotsHandler);
adminOrdersRouter.patch(
  '/slots/:id',
  requireRole(UserRole.ADMIN),
  validate(AdminUpdateSlotSchema),
  updateSlotHandler
);

adminOrdersRouter.get(
  '/events',
  requireRole(UserRole.ADMIN),
  validate(AdminEventsQuerySchema),
  getAdminEventsHandler
);

