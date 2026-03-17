import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import { CreatePromoBannerSchema, UpdatePromoBannerSchema } from './promos.dto';
import {
  getPromosAdminHandler,
  createPromoHandler,
  updatePromoHandler,
} from './promos.controller';

export const adminPromosRouter = Router();

adminPromosRouter.use(requireAuth);
adminPromosRouter.use(requireRole(UserRole.ADMIN));

adminPromosRouter.get('/promos', getPromosAdminHandler);
adminPromosRouter.post('/promos', validate(CreatePromoBannerSchema), createPromoHandler);
adminPromosRouter.patch('/promos/:id', validate(UpdatePromoBannerSchema), updatePromoHandler);
