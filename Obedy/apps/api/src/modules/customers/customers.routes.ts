import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import {
  getCustomersHandler,
  getCustomerHandler,
  updateCustomerHandler,
  addTagHandler,
  removeTagHandler,
  emitSleepingHandler,
  manualNudgeHandler,
} from './customers.controller';

export const adminCustomersRouter = Router();

adminCustomersRouter.use(requireAuth, requireRole(UserRole.ADMIN));

adminCustomersRouter.get('/customers', getCustomersHandler);
adminCustomersRouter.get('/customers/:userId', getCustomerHandler);
adminCustomersRouter.patch('/customers/:userId', updateCustomerHandler);
adminCustomersRouter.post('/customers/:userId/tags/add', addTagHandler);
adminCustomersRouter.post('/customers/:userId/tags/remove', removeTagHandler);
adminCustomersRouter.post('/customers/sleeping/emit', emitSleepingHandler);
adminCustomersRouter.post('/customers/:userId/nudge', manualNudgeHandler);
