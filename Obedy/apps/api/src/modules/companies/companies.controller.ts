import { Request, Response } from 'express';
import {
  getCompanyBySlug,
  joinCompany,
  getMyCompany,
  getAdminCompanies,
  getAdminCompanyById,
  createCompany,
  updateCompany,
  getCompanyLedger,
  getCompanyOrders,
  getInviteLink,
} from './companies.service';
import {
  CompanySlugQuerySchema,
  JoinCompanySchema,
  AdminCompaniesQuerySchema,
  AdminCreateCompanySchema,
  AdminUpdateCompanySchema,
  AdminLedgerQuerySchema,
  AdminCompanyOrdersQuerySchema,
} from './companies.dto';

export async function getBySlugHandler(req: Request, res: Response) {
  const query = CompanySlugQuerySchema.parse(req.query);
  const company = await getCompanyBySlug(query.slug);
  if (!company) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, company });
}

export async function joinHandler(req: Request, res: Response) {
  const userId = (req as any).user?.id;
  if (!userId) {
    return res.status(401).json({
      ok: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  }
  const body = JoinCompanySchema.parse(req.body);
  try {
    const result = await joinCompany(userId, body);
    res.json({ ok: true, ...result });
  } catch (e: any) {
    if (e.code === 'COMPANY_NOT_FOUND') {
      return res.status(404).json({
        ok: false,
        error: { code: 'COMPANY_NOT_FOUND', message: e.message },
      });
    }
    throw e;
  }
}

export async function getMyCompanyHandler(req: Request, res: Response) {
  const userId = (req as any).user?.id;
  if (!userId) {
    return res.status(401).json({
      ok: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  }
  const company = await getMyCompany(userId);
  res.json({ ok: true, company });
}

export async function getAdminCompaniesHandler(req: Request, res: Response) {
  const query = AdminCompaniesQuerySchema.parse(req.query);
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const list = await getAdminCompanies(query.cityId, userId, userRole);
  res.json({ ok: true, companies: list });
}

export async function getAdminCompanyHandler(req: Request, res: Response) {
  const { id } = req.params;
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const company = await getAdminCompanyById(id, userId, userRole);
  if (!company) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, company });
}

export async function createCompanyHandler(req: Request, res: Response) {
  const body = AdminCreateCompanySchema.parse(req.body);
  try {
    const company = await createCompany(body);
    res.status(201).json({ ok: true, company });
  } catch (e: any) {
    if (e.code === 'SLUG_EXISTS') {
      return res.status(400).json({
        ok: false,
        error: { code: 'SLUG_EXISTS', message: e.message },
      });
    }
    throw e;
  }
}

export async function updateCompanyHandler(req: Request, res: Response) {
  const { id } = req.params;
  const body = AdminUpdateCompanySchema.parse(req.body);
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const company = await updateCompany(id, body, userId, userRole);
  if (!company) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, company });
}

export async function getLedgerHandler(req: Request, res: Response) {
  const { id } = req.params;
  const query = AdminLedgerQuerySchema.parse(req.query);
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const ledgers = await getCompanyLedger(id, query.from, query.to, userId, userRole);
  if (ledgers === null) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, ledgers });
}

export async function getCompanyOrdersHandler(req: Request, res: Response) {
  const { id } = req.params;
  const query = AdminCompanyOrdersQuerySchema.parse(req.query);
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const orders = await getCompanyOrders(id, query.date, query.slotId, userId, userRole);
  if (orders === null) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, orders });
}

export async function getInviteLinkHandler(req: Request, res: Response) {
  const { id } = req.params;
  const userId = (req as any).user?.id;
  const userRole = (req as any).user?.role;
  const result = await getInviteLink(id, userId, userRole);
  if (!result) {
    return res.status(404).json({
      ok: false,
      error: { code: 'COMPANY_NOT_FOUND', message: 'Company not found' },
    });
  }
  res.json({ ok: true, ...result });
}
