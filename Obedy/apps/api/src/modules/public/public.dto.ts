import { z } from 'zod';
import { DateKeySchema } from '../../utils/date';

export const PublicMenuQuerySchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  date: DateKeySchema,
});

export const PublicSlotsQuerySchema = z.object({
  cityId: z.string().min(1),
  date: DateKeySchema.optional(),
});

export const PublicOrderItemSchema = z.object({
  dishId: z.string().min(1),
  qty: z.number().int().positive().max(10),
});

export const PublicCreateOrderSchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  deliveryDate: DateKeySchema,
  customerName: z.string().min(1),
  phone: z.string().min(5),
  address: z.string().min(3),
  comment: z.string().max(500).optional(),
  items: z.array(PublicOrderItemSchema).min(1).max(20),
  applyBoxPricing: z.boolean().optional().default(false),
  companyId: z.string().min(1).optional(),
  companySlug: z.string().min(1).max(100).optional(),
});

export const SubscriptionLeadSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.string().min(5).max(20),
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent required' }) }),
});
export type SubscriptionLeadInput = z.infer<typeof SubscriptionLeadSchema>;

export type PublicMenuQuery = z.infer<typeof PublicMenuQuerySchema>;
export type PublicSlotsQuery = z.infer<typeof PublicSlotsQuerySchema>;
export type PublicCreateOrderInput = z.infer<typeof PublicCreateOrderSchema>;

