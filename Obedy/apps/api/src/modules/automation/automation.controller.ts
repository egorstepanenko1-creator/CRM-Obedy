import { Request, Response } from 'express';
import {
  getMenuTomorrow,
  getUsersBySegmentForAutomation,
  getOrdersSummary,
  automationSendPush,
} from './automation.service';
import { refreshAllSegments } from '../segments/segments.service';
import {
  MenuTomorrowQuerySchema,
  UsersBySegmentQuerySchema,
  OrdersSummaryQuerySchema,
  AutomationSendPushSchema,
} from './automation.dto';

export async function menuTomorrowHandler(req: Request, res: Response): Promise<void> {
  const q = MenuTomorrowQuerySchema.parse(req.query);
  const data = await getMenuTomorrow(q.cityId, q.date);
  res.json({ ok: true, ...data });
}

export async function usersBySegmentHandler(req: Request, res: Response): Promise<void> {
  const q = UsersBySegmentQuerySchema.parse(req.query);
  const users = await getUsersBySegmentForAutomation(q.segment);
  res.json({ ok: true, users });
}

export async function ordersSummaryHandler(req: Request, res: Response): Promise<void> {
  const q = OrdersSummaryQuerySchema.parse(req.query);
  const data = await getOrdersSummary(q.date, q.cityId);
  res.json({ ok: true, ...data });
}

export async function sendPushHandler(req: Request, res: Response): Promise<void> {
  const body = AutomationSendPushSchema.parse(req.body);
  const result = await automationSendPush(body);
  res.json({ ok: true, sent: result.sent, failed: result.failed });
}

export async function segmentsRefreshHandler(_req: Request, res: Response): Promise<void> {
  const result = await refreshAllSegments();
  res.json({ ok: true, updated: result.updated });
}
