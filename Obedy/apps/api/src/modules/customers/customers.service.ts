import { CustomerSource, EventType } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { emitEvent } from '../events/events.service';
import type { AdminCustomersQuery } from './customers.dto';

export async function getCustomers(query: AdminCustomersQuery) {
  const { source, tag, sleepingDays } = query;

  const profileWhere: any = {};
  if (source) profileWhere.source = source as CustomerSource;
  if (tag) profileWhere.tags = { has: tag };
  if (sleepingDays != null) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - sleepingDays);
    profileWhere.lastOrderDate = { lt: cutoff };
  }

  const where =
    Object.keys(profileWhere).length > 0
      ? { profile: profileWhere }
      : { profile: { isNot: null } };

  const users = await prisma.user.findMany({
    where,
    include: {
      profile: true,
    },
    take: 500,
  });

  users.sort((a, b) => {
    const aDate = a.profile?.lastOrderDate?.getTime() ?? 0;
    const bDate = b.profile?.lastOrderDate?.getTime() ?? 0;
    return bDate - aDate;
  });

  return users
    .filter((u) => u.profile != null)
    .map((u) => ({
      id: u.id,
      phone: u.phone,
      role: u.role,
      profile: u.profile && {
        name: u.profile.name,
        source: u.profile.source,
        tags: u.profile.tags,
        comment: u.profile.comment,
        lastOrderDate: u.profile.lastOrderDate,
        ordersCount: u.profile.ordersCount,
        totalSpent: u.profile.totalSpent,
        avgOrderValue: u.profile.avgOrderValue,
      },
    }));
}

export async function getCustomerById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      orders: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      },
    },
  });

  if (!user) return null;

  return {
    id: user.id,
    phone: user.phone,
    role: user.role,
    profile: user.profile,
    recentOrders: user.orders,
  };
}

export async function updateCustomer(
  userId: string,
  data: { name?: string; source?: CustomerSource; tags?: string[]; comment?: string | null }
) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    const err: any = new Error('Customer profile not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  await prisma.customerProfile.update({
    where: { userId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.source !== undefined && { source: data.source }),
      ...(data.tags !== undefined && { tags: data.tags }),
      ...(data.comment !== undefined && { comment: data.comment }),
    },
  });

  await emitEvent({
    type: EventType.CUSTOMER_TAGGED,
    payload: { userId, updated: data },
    userId,
  });

  return getCustomerById(userId);
}

export async function addTag(userId: string, tag: string) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    const err: any = new Error('Customer profile not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  const tags = profile.tags.includes(tag) ? profile.tags : [...profile.tags, tag];

  await prisma.customerProfile.update({
    where: { userId },
    data: { tags },
  });

  await emitEvent({
    type: EventType.CUSTOMER_TAGGED,
    payload: { userId, tag, action: 'add' },
    userId,
  });

  return getCustomerById(userId);
}

export async function removeTag(userId: string, tag: string) {
  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    const err: any = new Error('Customer profile not found');
    err.code = 'NOT_FOUND';
    throw err;
  }

  const tags = profile.tags.filter((t) => t !== tag);

  await prisma.customerProfile.update({
    where: { userId },
    data: { tags },
  });

  await emitEvent({
    type: EventType.CUSTOMER_TAGGED,
    payload: { userId, tag, action: 'remove' },
    userId,
  });

  return getCustomerById(userId);
}

/** Emit CUSTOMER_SLEEPING_DETECTED for customers who have not ordered in the last N days. Dedup by campaignKey: one touch per client per campaign. */
export async function emitSleepingEvents(sleepingDays: number) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - sleepingDays);

  const dateKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const campaignKey = `sleeping_${sleepingDays}_${dateKey}`;

  const profiles = await prisma.customerProfile.findMany({
    where: {
      lastOrderDate: { lt: cutoff },
      ordersCount: { gt: 0 },
    },
    select: { userId: true },
  });

  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  const existing = await prisma.eventLog.findMany({
    where: {
      type: EventType.CUSTOMER_SLEEPING_DETECTED,
      createdAt: { gte: twoDaysAgo },
    },
    select: { payload: true },
  });

  const sent = new Set<string>();
  for (const e of existing) {
    const p = e.payload as { userId?: string; campaignKey?: string } | null;
    if (p?.userId && p?.campaignKey) sent.add(`${p.userId}_${p.campaignKey}`);
  }

  let emitted = 0;
  for (const { userId } of profiles) {
    if (sent.has(`${userId}_${campaignKey}`)) continue;
    await emitEvent({
      type: EventType.CUSTOMER_SLEEPING_DETECTED,
      payload: { userId, sleepingDays, cutoff: cutoff.toISOString(), campaignKey },
      userId,
    });
    sent.add(`${userId}_${campaignKey}`);
    emitted++;
  }

  return { emitted };
}

const RETURNED_TAG = 'RETURNED_7D';
const SLEEPING_LOOKBACK_DAYS = 7;

/** If this user had CUSTOMER_SLEEPING_DETECTED in the last N days, add RETURNED_7D tag and emit CUSTOMER_REACTIVATED. Call after order creation. */
export async function markReturnedIfSleeping(userId: string): Promise<void> {
  const since = new Date();
  since.setDate(since.getDate() - SLEEPING_LOOKBACK_DAYS);

  const hadSleeping = await prisma.eventLog.findFirst({
    where: {
      type: EventType.CUSTOMER_SLEEPING_DETECTED,
      userId,
      createdAt: { gte: since },
    },
  });

  if (!hadSleeping) return;

  const profile = await prisma.customerProfile.findUnique({
    where: { userId },
  });
  if (!profile) return;
  if (profile.tags.includes(RETURNED_TAG)) return;

  await prisma.customerProfile.update({
    where: { userId },
    data: { tags: [...profile.tags, RETURNED_TAG] },
  });

  await emitEvent({
    type: EventType.CUSTOMER_REACTIVATED,
    payload: { userId, reason: 'order_after_sleeping', tag: RETURNED_TAG },
    userId,
  });
}

/** Emit MANUAL_NUDGE for n8n (e.g. manual "напомнить" from admin). */
export async function emitManualNudge(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user?.profile) {
    const err: any = new Error('Customer not found');
    err.code = 'NOT_FOUND';
    throw err;
  }
  await emitEvent({
    type: EventType.MANUAL_NUDGE,
    payload: { userId, phone: user.phone, source: user.profile.source },
    userId,
  });
}
