import { Request, Response } from 'express';
import { sendNotification } from './notifications.service';
import { SendNotificationSchema } from './notifications.dto';

export async function sendNotificationHandler(req: Request, res: Response): Promise<void> {
  const body = SendNotificationSchema.parse(req.body);
  const result = await sendNotification(body);
  res.json({ ok: true, sent: result.sent, failed: result.failed });
}
