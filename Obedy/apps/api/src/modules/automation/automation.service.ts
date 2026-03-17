import { UserSegmentType } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateKeyToUtcDayRange, dateToDateKey } from '../../utils/date';
import { getPublicMenu } from '../public/public.service';
import { getUsersBySegment } from '../segments/segments.service';
import { sendPushToPhones, sendPushToUserIds } from '../push/push.service';
import { getPushTemplateByCode } from '../pushTemplates/pushTemplates.service';

export async function getMenuTomorrow(cityId?: string, dateKey?: string) {
  const date = dateKey ?? dateToDateKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const cities = cityId
    ? await prisma.city.findMany({ where: { id: cityId, isActive: true }, select: { id: true } })
    : await prisma.city.findMany({ where: { isActive: true }, select: { id: true } });
  const cid = cities[0]?.id;
  if (!cid) return { date, cityId: cityId ?? null, menu: null };
  const slot = await prisma.deliverySlot.findFirst({
    where: { cityId: cid, isActive: true },
    select: { id: true },
  });
  if (!slot) return { date, cityId: cid, menu: null };
  const menu = await getPublicMenu({
    cityId: cid,
    slotId: slot.id,
    date,
  });
  return { date, cityId: cid, menu };
}

export async function getUsersBySegmentForAutomation(segment: string) {
  const seg = segment as UserSegmentType;
  return getUsersBySegment(seg);
}

export async function getOrdersSummary(dateKey?: string, cityId?: string) {
  const date = dateKey ?? dateToDateKey(new Date());
  const { start, end } = dateKeyToUtcDayRange(date);
  const where: { deliveryDate: { gte: Date; lt: Date }; cityId?: string } = {
    deliveryDate: { gte: start, lt: end },
  };
  if (cityId) where.cityId = cityId;
  const [orders, bySlot] = await Promise.all([
    prisma.order.findMany({
      where,
      select: { id: true, totalPrice: true, status: true, deliverySlotId: true },
    }),
    prisma.order.groupBy({
      by: ['deliverySlotId'],
      where,
      _count: { id: true },
      _sum: { totalPrice: true },
    }),
  ]);
  return {
    date,
    totalOrders: orders.length,
    totalRevenue: orders.reduce((s, o) => s + o.totalPrice, 0),
    bySlot: bySlot.map((s) => ({
      slotId: s.deliverySlotId,
      orders: s._count.id,
      revenue: s._sum.totalPrice ?? 0,
    })),
  };
}

export async function automationSendPush(body: {
  templateCode?: string;
  title?: string;
  body?: string;
  segment?: string;
  phoneIds?: string[];
  userIds?: string[];
}): Promise<{ sent: number; failed: number }> {
  let title = body.title;
  let bodyText = body.body;
  if (body.templateCode) {
    const template = await getPushTemplateByCode(body.templateCode);
    if (!template) throw new Error(`PushTemplate not found: ${body.templateCode}`);
    title = template.title;
    bodyText = template.body;
  }
  if (!title || !bodyText) throw new Error('title and body required (from templateCode or body)');
  let sent = 0;
  let failed = 0;
  if (body.segment) {
    const users = await getUsersBySegment(body.segment as UserSegmentType);
    const ids = users.map((u) => u.userId);
    const r = await sendPushToUserIds(ids, title, bodyText);
    sent += r.sent;
    failed += r.failed;
  }
  if (body.phoneIds?.length) {
    const r = await sendPushToPhones(body.phoneIds, title, bodyText);
    sent += r.sent;
    failed += r.failed;
  }
  if (body.userIds?.length) {
    const r = await sendPushToUserIds(body.userIds, title, bodyText);
    sent += r.sent;
    failed += r.failed;
  }
  return { sent, failed };
}
