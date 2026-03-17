import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import { UpdatePushTemplateSchema } from './pushTemplates.dto';
import { getPushTemplatesHandler, patchPushTemplateHandler } from './pushTemplates.controller';

export const adminPushTemplatesRouter = Router();

adminPushTemplatesRouter.use(requireAuth);
adminPushTemplatesRouter.use(requireRole(UserRole.ADMIN));

adminPushTemplatesRouter.get('/push-templates', getPushTemplatesHandler);
adminPushTemplatesRouter.patch('/push-templates/:id', validate(UpdatePushTemplateSchema), patchPushTemplateHandler);
