import { z } from 'zod';

export const AdminUpdateDishSchema = z.object({
  calories: z.number().int().min(0).max(5000).nullable().optional(),
  photoUrl: z.string().url().nullable().optional(),
  // Optional: replace recipe ingredients (array of { ingredientId, quantityPerPortion })
  recipeIngredients: z
    .array(
      z.object({
        ingredientId: z.string().min(1),
        quantityPerPortion: z.number().int().min(0),
      })
    )
    .optional(),
});

export type AdminUpdateDishBody = z.infer<typeof AdminUpdateDishSchema>;
