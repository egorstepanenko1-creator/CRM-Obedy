import { Request, Response } from 'express';
import {
  VkIncomingSchema,
  VkMessageSchema,
  VkCommentSchema,
  VkMenuQuerySchema,
  VkSessionQuerySchema,
  VkSessionUpdateSchema,
  EventsAckSchema,
  EventsPullQuerySchema,
  CampaignsSleepingEmitSchema,
} from './integrations.dto';
import {
  ackEvents,
  handleVkIncoming,
  handleVkMessage,
  handleVkComment,
  getVkMenu,
  pullEvents,
  getOrCreateVkSession,
  updateVkSession,
  resetVkSession,
} from './integrations.service';
import { emitSleepingEvents } from '../customers/customers.service';

export const vkIncomingHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = VkIncomingSchema.parse(req.body);

  const result = await handleVkIncoming(parsed);

  res.json(result);
};

export const eventsPullHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = EventsPullQuerySchema.parse(req.query);

  const events = await pullEvents({
    since: parsed.since,
    limit: parsed.limit,
  });

  res.json({ events });
};

export const eventsAckHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = EventsAckSchema.parse(req.body);

  const result = await ackEvents(parsed.ids);

  res.json({ ok: true, ...result });
};

export const campaignsSleepingEmitHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = CampaignsSleepingEmitSchema.parse(req.body);
  const result = await emitSleepingEvents(parsed.sleepingDays);
  res.json({ ok: true, emitted: result.emitted });
};

export const vkSessionGetHandler = async (req: Request, res: Response): Promise<void> => {
  const query = VkSessionQuerySchema.parse(req.query);
  const session = await getOrCreateVkSession(query.vkUserId, query.peerId);
  res.json({ ok: true, session });
};

export const vkSessionUpdateHandler = async (req: Request, res: Response): Promise<void> => {
  const body = VkSessionUpdateSchema.parse(req.body);
  const session = await updateVkSession(body);
  res.json({ ok: true, session });
};

export const vkSessionResetHandler = async (req: Request, res: Response): Promise<void> => {
  const body = VkSessionQuerySchema.parse(req.body);
  const session = await resetVkSession(body.vkUserId, body.peerId);
  res.json({ ok: true, session });
};

export const vkMessageHandler = async (req: Request, res: Response): Promise<void> => {
  const body = VkMessageSchema.parse(req.body);
  const result = await handleVkMessage(body);
  res.json(result);
};

export const vkCommentHandler = async (req: Request, res: Response): Promise<void> => {
  const body = VkCommentSchema.parse(req.body);
  const result = await handleVkComment(body);
  res.json(result);
};

export const vkMenuHandler = async (req: Request, res: Response): Promise<void> => {
  const query = VkMenuQuerySchema.parse(req.query);
  const menu = await getVkMenu({
    cityId: query.cityId,
    slotName: query.slotName,
    date: query.date,
    limitPerCategory: query.limitPerCategory,
  });
  if (!menu) {
    res.status(404).json({ ok: false, error: 'Menu not found' });
    return;
  }
  res.json({ ok: true, menu });
};

