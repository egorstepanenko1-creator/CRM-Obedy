import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import { ProductionQuerySchema, ProductionSlotBodySchema } from './production.dto';
import {
  getProductionHandler,
  freezeSlotHandler,
  unfreezeSlotHandler,
  doneSlotHandler,
} from './production.controller';

export const adminProductionRouter = Router();

adminProductionRouter.use(requireAuth);
adminProductionRouter.use(requireRole(UserRole.ADMIN));

adminProductionRouter.get('/production', validate(ProductionQuerySchema, 'query'), getProductionHandler);
adminProductionRouter.post('/production/freeze', validate(ProductionSlotBodySchema), freezeSlotHandler);
adminProductionRouter.post('/production/unfreeze', validate(ProductionSlotBodySchema), unfreezeSlotHandler);
adminProductionRouter.post('/production/done', validate(ProductionSlotBodySchema), doneSlotHandler);
