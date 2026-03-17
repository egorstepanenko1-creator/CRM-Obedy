import { z } from 'zod';

export const SendNotificationSchema = z.object({
  templateCode: z.string().optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  phoneIds: z.array(z.string().min(10)).optional(),
  userIds: z.array(z.string().min(1)).optional(),
}).refine((d) => (d.phoneIds?.length ?? 0) > 0 || (d.userIds?.length ?? 0) > 0, {
  message: 'At least one of phoneIds or userIds must be non-empty',
});
export type SendNotificationBody = z.infer<typeof SendNotificationSchema>;
