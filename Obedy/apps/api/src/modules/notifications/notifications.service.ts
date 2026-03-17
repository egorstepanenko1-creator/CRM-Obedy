import { MarketingEventType } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { sendPushToPhones, sendPushToUserIds } from '../push/push.service';
import type { SendNotificationBody } from './notifications.dto';

export async function sendNotification(body: SendNotificationBody): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  if (body.phoneIds?.length) {
    const r = await sendPushToPhones(body.phoneIds, body.title, body.body);
    sent += r.sent;
    failed += r.failed;
  }
  if (body.userIds?.length) {
    const r = await sendPushToUserIds(body.userIds, body.title, body.body);
    sent += r.sent;
    failed += r.failed;
  }
  const usersTargeted = (body.phoneIds?.length ?? 0) + (body.userIds?.length ?? 0);
  await prisma.marketingEvent.create({
    data: {
      type: MarketingEventType.PUSH,
      templateCode: body.templateCode ?? null,
      usersTargeted,
      ordersGenerated: 0,
    },
  });
  return { sent, failed };
}
