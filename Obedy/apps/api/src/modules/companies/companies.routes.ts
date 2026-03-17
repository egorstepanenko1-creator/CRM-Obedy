import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { requireAuth } from '../../middlewares/auth';
import { requireRole, requireRoleAny } from '../../middlewares/rbac';
import {
  getBySlugHandler,
  joinHandler,
  getMyCompanyHandler,
  getAdminCompaniesHandler,
  getAdminCompanyHandler,
  createCompanyHandler,
  updateCompanyHandler,
  getLedgerHandler,
  getCompanyOrdersHandler,
  getInviteLinkHandler,
} from './companies.controller';

export const publicCompaniesRouter = Router();
publicCompaniesRouter.get('/companies/by-slug', getBySlugHandler);

export const meCompaniesRouter = Router();
meCompaniesRouter.use(requireAuth);
meCompaniesRouter.post('/company/join', joinHandler);
meCompaniesRouter.get('/company', getMyCompanyHandler);

const companyViewRoles: UserRole[] = [UserRole.ADMIN, UserRole.OPERATOR, UserRole.KITCHEN];
export const adminCompaniesRouter = Router();
adminCompaniesRouter.use(requireAuth, requireRoleAny(companyViewRoles));
adminCompaniesRouter.get('/companies', getAdminCompaniesHandler);
adminCompaniesRouter.get('/companies/:id', getAdminCompanyHandler);
adminCompaniesRouter.get('/companies/:id/ledger', getLedgerHandler);
adminCompaniesRouter.get('/companies/:id/orders', getCompanyOrdersHandler);
adminCompaniesRouter.post('/companies/:id/members/invite', getInviteLinkHandler);
adminCompaniesRouter.post('/companies', requireRole(UserRole.ADMIN), createCompanyHandler);
adminCompaniesRouter.patch('/companies/:id', requireRole(UserRole.ADMIN), updateCompanyHandler);
