import { z } from 'zod';

export const CreateSupplierSchema = z.object({
  name: z.string().min(1),
  contact: z.string().optional(),
});
export type CreateSupplierBody = z.infer<typeof CreateSupplierSchema>;

export const ImportPriceRowSchema = z.object({
  ingredientName: z.string().min(1),
  price: z.number().positive(),
  unit: z.string().default('kg'),
});
export const ImportPriceBodySchema = z.object({
  supplierId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rows: z.array(ImportPriceRowSchema),
});
export type ImportPriceBody = z.infer<typeof ImportPriceBodySchema>;

export const PurchasesRecommendationQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cityId: z.string().min(1).optional(),
});
export type PurchasesRecommendationQuery = z.infer<typeof PurchasesRecommendationQuerySchema>;
