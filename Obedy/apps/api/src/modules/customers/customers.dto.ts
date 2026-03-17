import { z } from 'zod';

export const AdminCustomersQuerySchema = z.object({
  source: z.string().optional(),
  tag: z.string().optional(),
  sleepingDays: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : undefined))
    .pipe(z.number().int().positive().max(365).optional()),
});

export const AdminUpdateCustomerSchema = z.object({
  name: z.string().min(0).max(200).optional(),
  source: z.enum(['VK', 'PWA', 'OFFLINE', 'PHONE']).optional(),
  tags: z.array(z.string().max(50)).optional(),
  comment: z.string().max(1000).optional().nullable(),
});

export const AdminAddTagSchema = z.object({
  tag: z.string().min(1).max(50),
});

export const AdminRemoveTagSchema = z.object({
  tag: z.string().min(1).max(50),
});

export const AdminEmitSleepingSchema = z.object({
  sleepingDays: z.number().int().positive().max(365),
});

export type AdminCustomersQuery = z.infer<typeof AdminCustomersQuerySchema>;
