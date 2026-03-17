import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { validate } from '../../middlewares/validate';
import { SendNotificationSchema } from './notifications.dto';
import { sendNotificationHandler } from './notifications.controller';

export const adminNotificationsRouter = Router();

adminNotificationsRouter.use(requireAuth);
adminNotificationsRouter.use(requireRole(UserRole.ADMIN));
adminNotificationsRouter.post('/notifications/send', validate(SendNotificationSchema), sendNotificationHandler);
