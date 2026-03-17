import { z } from 'zod';

export const UpdatePushTemplateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().max(2000).optional(),
  isActive: z.boolean().optional(),
});
export type UpdatePushTemplateBody = z.infer<typeof UpdatePushTemplateSchema>;
