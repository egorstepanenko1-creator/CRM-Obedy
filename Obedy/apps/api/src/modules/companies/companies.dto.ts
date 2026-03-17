import { z } from 'zod';
import { DateKeySchema } from '../../utils/date';

export const CompanySlugQuerySchema = z.object({
  slug: z.string().min(1).max(100),
});

export const JoinCompanySchema = z.object({
  slug: z.string().min(1).max(100),
});

export const AdminCompaniesQuerySchema = z.object({
  cityId: z.string().min(1).optional(),
});

export const AdminCreateCompanySchema = z.object({
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(200),
  cityId: z.string().min(1),
  billingModel: z.enum(['SELF_PAY', 'COMPANY_PAY', 'MIXED']),
  minOrdersForBonus: z.number().int().min(1).max(1000).optional().default(10),
  bonusPercent: z.number().int().min(0).max(100).optional().default(5),
  companyPaysBaseAmount: z.number().int().min(0).optional().nullable(),
});

export const AdminUpdateCompanySchema = z.object({
  name: z.string().min(1).max(200).optional(),
  isActive: z.boolean().optional(),
  billingModel: z.enum(['SELF_PAY', 'COMPANY_PAY', 'MIXED']).optional(),
  minOrdersForBonus: z.number().int().min(1).max(1000).optional(),
  bonusPercent: z.number().int().min(0).max(100).optional(),
  companyPaysBaseAmount: z.number().int().min(0).optional().nullable(),
});

export const AdminLedgerQuerySchema = z.object({
  from: DateKeySchema.optional(),
  to: DateKeySchema.optional(),
});

export const AdminCompanyOrdersQuerySchema = z.object({
  date: DateKeySchema.optional(),
  slotId: z.string().min(1).optional(),
});

export type JoinCompanyInput = z.infer<typeof JoinCompanySchema>;
export type AdminCreateCompanyInput = z.infer<typeof AdminCreateCompanySchema>;
export type AdminUpdateCompanyInput = z.infer<typeof AdminUpdateCompanySchema>;
