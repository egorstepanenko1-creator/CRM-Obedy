import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRoleAny } from '../../middlewares/rbac';
import { listHandler, getByIdHandler, replyHandler } from './conversations.controller';

export const adminConversationsRouter = Router();

adminConversationsRouter.use(requireAuth, requireRoleAny([UserRole.ADMIN, UserRole.OPERATOR]));

adminConversationsRouter.get('/conversations', listHandler);
adminConversationsRouter.get('/conversations/:id', getByIdHandler);
adminConversationsRouter.post('/conversations/:id/reply', replyHandler);
