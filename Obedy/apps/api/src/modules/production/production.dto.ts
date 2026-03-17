import { z } from 'zod';
import { DateKeySchema } from '../../utils/date';

export const ProductionQuerySchema = z.object({
  cityId: z.string().min(1),
  date: DateKeySchema,
});
export type ProductionQuery = z.infer<typeof ProductionQuerySchema>;

export const ProductionSlotBodySchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  date: DateKeySchema,
});
export type ProductionSlotBody = z.infer<typeof ProductionSlotBodySchema>;
