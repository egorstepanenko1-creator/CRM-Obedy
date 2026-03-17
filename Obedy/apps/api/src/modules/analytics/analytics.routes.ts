import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { getCampaignsHandler, getFinanceSummaryHandler, getOverviewHandler } from './analytics.controller';

export const adminAnalyticsRouter = Router();

adminAnalyticsRouter.use(requireAuth, requireRole(UserRole.ADMIN));

adminAnalyticsRouter.get('/analytics/overview', getOverviewHandler);
adminAnalyticsRouter.get('/analytics/campaigns', getCampaignsHandler);
adminAnalyticsRouter.get('/analytics/finance-summary', getFinanceSummaryHandler);
