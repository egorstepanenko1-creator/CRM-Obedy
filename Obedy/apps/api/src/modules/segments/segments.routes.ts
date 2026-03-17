import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { refreshSegmentsHandler } from './segments.controller';

export const adminSegmentsRouter = Router();

adminSegmentsRouter.use(requireAuth);
adminSegmentsRouter.use(requireRole(UserRole.ADMIN));
adminSegmentsRouter.post('/segments/refresh', refreshSegmentsHandler);
