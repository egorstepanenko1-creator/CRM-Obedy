import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import {
  CreateSupplierSchema,
  ImportPriceBodySchema,
  PurchasesRecommendationQuerySchema,
} from './suppliers.dto';
import {
  listSuppliersHandler,
  createSupplierHandler,
  importPriceHandler,
  purchaseRecommendationHandler,
} from './suppliers.controller';

export const adminSuppliersRouter = Router();

adminSuppliersRouter.use(requireAuth);
adminSuppliersRouter.use(requireRole(UserRole.ADMIN));

adminSuppliersRouter.get('/suppliers', listSuppliersHandler);
adminSuppliersRouter.post('/suppliers', validate(CreateSupplierSchema), createSupplierHandler);
adminSuppliersRouter.post('/suppliers/import-price', validate(ImportPriceBodySchema), importPriceHandler);
adminSuppliersRouter.get(
  '/purchases/recommendation',
  validate(PurchasesRecommendationQuerySchema, 'query'),
  purchaseRecommendationHandler
);
