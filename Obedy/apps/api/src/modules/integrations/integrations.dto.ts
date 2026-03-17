import { z } from 'zod';
import { DateKeySchema } from '../../utils/date';
import { PublicOrderItemSchema } from '../public/public.dto';

export const VkIncomingSchema = z.object({
  source: z.literal('vk'),
  externalId: z.string().min(1),
  cityId: z.string().min(1),
  slotId: z.string().optional(),
  slotName: z.string().optional(),
  deliveryDate: DateKeySchema,
  phone: z.string().min(5),
  name: z.string().min(1),
  address: z.string().min(3),
  comment: z.string().optional(),
  vkUserId: z.string().optional(),
  messageText: z.string().optional(),
  items: z.array(PublicOrderItemSchema).min(1),
  applyBoxPricing: z.boolean().optional().default(false),
  companyId: z.string().min(1).optional(),
  companySlug: z.string().min(1).max(100).optional(),
});

export const VkSessionQuerySchema = z.object({
  vkUserId: z.string().min(1),
  peerId: z.string().min(1),
});

export const VkSessionUpdateSchema = z.object({
  vkUserId: z.string().min(1),
  peerId: z.string().min(1),
  state: z.enum(['IDLE', 'SELECT_SLOT', 'SELECT_CATEGORY', 'SELECT_DISH', 'CONFIRM_ORDER']),
  payload: z.record(z.unknown()).optional().default({}),
  cityId: z.string().min(1).optional().nullable(),
  companyId: z.string().min(1).optional().nullable(),
});

export type VkIncomingInput = z.infer<typeof VkIncomingSchema>;
export type VkSessionUpdateInput = z.infer<typeof VkSessionUpdateSchema>;

export const EventsPullQuerySchema = z.object({
  since: z.string().datetime().optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 100))
    .pipe(z.number().int().positive().max(500)),
});

export const EventsAckSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export const CampaignsSleepingEmitSchema = z.object({
  sleepingDays: z.number().int().positive().max(365),
});

export const VkMessageSchema = z.object({
  externalId: z.string().min(1),
  vkUserId: z.string().min(1),
  peerId: z.string().min(1),
  text: z.string().max(4000),
  payload: z.record(z.unknown()).optional(),
  type: z.literal('message_new'),
});

export const VkCommentSchema = z.object({
  externalId: z.string().min(1),
  vkUserId: z.string().optional(),
  peerId: z.string().optional(),
  text: z.string().max(4000),
  postId: z.string().min(1),
  type: z.literal('comment_new'),
});

export const VkMenuQuerySchema = z.object({
  cityId: z.string().min(1),
  slotName: z.string().min(1),
  date: DateKeySchema,
  limitPerCategory: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 10))
    .pipe(z.number().int().positive().max(50)),
});

export type VkMessageInput = z.infer<typeof VkMessageSchema>;
export type VkCommentInput = z.infer<typeof VkCommentSchema>;

