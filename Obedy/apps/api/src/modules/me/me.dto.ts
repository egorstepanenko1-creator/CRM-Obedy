import { z } from 'zod';

export const MeOrdersQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 20))
    .pipe(z.number().int().positive().max(50)),
});

export const RepeatOrderBodySchema = z.object({
  cityId: z.string().min(1),
  slotId: z.string().min(1),
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in format YYYY-MM-DD'),
  applyBoxPricing: z.boolean().optional(),
});

export const ProfileUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  defaultAddress: z.string().max(500).optional(),
});

export const OnboardingQuizSchema = z.object({
  allergies: z.array(z.string()).max(20).optional().default([]),
  goal: z.string().max(100).optional(),
  preferences: z.record(z.unknown()).optional(),
});

export const EitherOrPreferenceSchema = z.object({
  cityId: z.string().min(1),
  leftDishId: z.string().min(1),
  rightDishId: z.string().min(1),
  chosenDishId: z.string().min(1),
  context: z
    .object({
      slot: z.string().optional(),
      date: z.string().optional(),
      lineType: z.string().optional(),
    })
    .optional(),
});

export const OrderRatingSchema = z.object({
  kitchenStars: z.number().int().min(1).max(3),
  deliveryStars: z.number().int().min(1).max(3),
  menuStars: z.number().int().min(1).max(3),
  comment: z.string().max(1000).optional(),
});


