import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import { createMenuDayItemHandler, deleteMenuDayItemHandler, getMenuDayHandler, updateMenuDayItemHandler } from './menuDay.controller';
import { CreateMenuDayItemSchema, MenuDayQuerySchema, UpdateMenuDayItemSchema } from './menuDay.dto';

export const adminMenuDayRouter = Router();

adminMenuDayRouter.use(requireAuth);

adminMenuDayRouter.get(
  '/menu-day',
  requireRole(UserRole.ADMIN),
  validate(MenuDayQuerySchema, 'query'),
  getMenuDayHandler
);

adminMenuDayRouter.patch(
  '/menu-day/items/:id',
  requireRole(UserRole.ADMIN),
  validate(UpdateMenuDayItemSchema),
  updateMenuDayItemHandler
);

adminMenuDayRouter.post(
  '/menu-day/items',
  requireRole(UserRole.ADMIN),
  validate(CreateMenuDayItemSchema),
  createMenuDayItemHandler
);

adminMenuDayRouter.delete(
  '/menu-day/items/:id',
  requireRole(UserRole.ADMIN),
  deleteMenuDayItemHandler
);
