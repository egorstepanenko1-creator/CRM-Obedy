import { z } from 'zod';
import { DateKeySchema } from '../../utils/date';

export const AdminOrdersQuerySchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  date: DateKeySchema,
  status: z.string().optional(),
});

export const AdminKitchenQuerySchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  date: DateKeySchema,
});

export const KitchenDailyPlanQuerySchema = z.object({
  cityId: z.string().min(1),
  date: DateKeySchema,
});
export type KitchenDailyPlanQuery = z.infer<typeof KitchenDailyPlanQuerySchema>;

export const AdminKitchenLoadQuerySchema = z.object({
  cityId: z.string().min(1),
  date: DateKeySchema,
});
export type AdminKitchenLoadQuery = z.infer<typeof AdminKitchenLoadQuerySchema>;

export const AdminUpdateStatusSchema = z.object({
  status: z.enum(['NEW', 'CONFIRMED', 'DELIVERED', 'CANCELLED']),
});

export const AdminUpdateSlotSchema = z.object({
  maxOrdersPerDay: z.number().int().min(0).nullable().optional(),
  priceModifier: z.number().int().optional(),
  incentiveType: z.enum(['NONE', 'FREE_DELIVERY', 'BONUS']).optional(),
  incentiveLabel: z.string().max(200).nullable().optional(),
});
export type AdminUpdateSlotBody = z.infer<typeof AdminUpdateSlotSchema>;

export const AdminEventsQuerySchema = z.object({
  status: z.enum(['pending', 'processed']).optional(),
  eventType: z.string().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 50))
    .pipe(z.number().int().min(1).max(200)),
  cursor: z.string().optional(),
});
export type AdminEventsQuery = z.infer<typeof AdminEventsQuerySchema>;

export const KitchenPreparedBodySchema = z.object({
  cityId: z.string().min(1),
  dishId: z.string().min(1),
  date: DateKeySchema,
  preparedQty: z.number().int().min(0),
});
export type KitchenPreparedBody = z.infer<typeof KitchenPreparedBodySchema>;

export type AdminOrdersQuery = z.infer<typeof AdminOrdersQuerySchema>;
export type AdminKitchenQuery = z.infer<typeof AdminKitchenQuerySchema>;

