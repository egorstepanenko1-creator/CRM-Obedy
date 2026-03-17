import { z } from 'zod';

export const MenuDayQuerySchema = z.object({
  cityId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type MenuDayQuery = z.infer<typeof MenuDayQuerySchema>;

export const UpdateMenuDayItemSchema = z.object({
  dishId: z.string().min(1).optional(),
  isAvailable: z.boolean().optional(),
  isStopped: z.boolean().optional(),
  price: z.number().int().min(0).optional(),
  position: z.number().int().min(0).optional(),
  maxQty: z.number().int().min(0).nullable().optional(),
});
export type UpdateMenuDayItemBody = z.infer<typeof UpdateMenuDayItemSchema>;

export const CreateMenuDayItemSchema = z.object({
  menuDayId: z.string().min(1),
  dishId: z.string().min(1),
  price: z.number().int().min(0),
  position: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
  isStopped: z.boolean().optional(),
});
export type CreateMenuDayItemBody = z.infer<typeof CreateMenuDayItemSchema>;
