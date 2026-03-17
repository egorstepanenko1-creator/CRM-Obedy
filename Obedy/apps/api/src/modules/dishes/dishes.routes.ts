import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import {
  getDishesHandler,
  getDishByIdHandler,
  updateDishHandler,
  getIngredientsHandler,
} from './dishes.controller';
import { AdminUpdateDishSchema } from './dishes.dto';

export const adminDishesRouter = Router();

adminDishesRouter.use(requireAuth);

adminDishesRouter.get('/dishes', requireRole(UserRole.ADMIN), getDishesHandler);
adminDishesRouter.get('/dishes/ingredients', requireRole(UserRole.ADMIN), getIngredientsHandler);
adminDishesRouter.get('/dishes/:id', requireRole(UserRole.ADMIN), getDishByIdHandler);
adminDishesRouter.patch(
  '/dishes/:id',
  requireRole(UserRole.ADMIN),
  validate(AdminUpdateDishSchema),
  updateDishHandler
);
