import { z } from 'zod';

export const MenuTomorrowQuerySchema = z.object({
  cityId: z.string().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type MenuTomorrowQuery = z.infer<typeof MenuTomorrowQuerySchema>;

export const UsersBySegmentQuerySchema = z.object({
  segment: z.enum(['NEW_USER', 'ACTIVE_USER', 'STREAK_USER', 'LOST_USER', 'SUBSCRIPTION_USER', 'OFFICE_CLIENT']),
});
export type UsersBySegmentQuery = z.infer<typeof UsersBySegmentQuerySchema>;

export const OrdersSummaryQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cityId: z.string().min(1).optional(),
});
export type OrdersSummaryQuery = z.infer<typeof OrdersSummaryQuerySchema>;

export const AutomationSendPushSchema = z
  .object({
    templateCode: z.string().optional(),
    title: z.string().min(1).optional(),
    body: z.string().min(1).optional(),
    segment: z.enum(['NEW_USER', 'ACTIVE_USER', 'STREAK_USER', 'LOST_USER', 'SUBSCRIPTION_USER', 'OFFICE_CLIENT']).optional(),
    phoneIds: z.array(z.string()).optional(),
    userIds: z.array(z.string()).optional(),
  })
  .refine((d) => d.segment || (d.phoneIds?.length ?? 0) > 0 || (d.userIds?.length ?? 0) > 0, {
    message: 'Provide segment or phoneIds or userIds',
  })
  .refine((d) => d.templateCode || (d.title && d.body), {
    message: 'Provide templateCode or both title and body',
  });
export type AutomationSendPushBody = z.infer<typeof AutomationSendPushSchema>;
