import { UserSegmentType } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { OrderStatus } from '@prisma/client';

const ACTIVE_DAYS = 30;
const NEW_USER_DAYS = 7;
const LOST_DAYS = 30;

/** Recompute and upsert user segments. Intended to run daily. */
export async function refreshAllSegments(): Promise<{ updated: number }> {
  const users = await prisma.user.findMany({
    where: { role: 'CLIENT' },
    select: { id: true },
  });
  let updated = 0;
  for (const user of users) {
    const segment = await computeSegmentForUser(user.id);
    if (segment) {
      await prisma.userSegment.upsert({
        where: { userId: user.id },
        update: { segment },
        create: { userId: user.id, segment },
      });
      updated++;
    }
  }
  return { updated };
}

async function computeSegmentForUser(userId: string): Promise<UserSegmentType | null> {
  const [orders, firstOrder, subscription, streak, companyMember] = await Promise.all([
    prisma.order.findMany({
      where: { userId, status: { in: [OrderStatus.NEW, OrderStatus.CONFIRMED, OrderStatus.DELIVERED] } },
      orderBy: { deliveryDate: 'desc' },
      take: 1,
      select: { deliveryDate: true, createdAt: true },
    }),
    prisma.order.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    }),
    prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE' },
      select: { id: true },
    }),
    prisma.customerStreak.findUnique({
      where: { userId },
      select: { currentStreak: true },
    }),
    prisma.companyMember.findFirst({
      where: { userId, isActive: true },
      select: { id: true },
    }),
  ]);

  if (subscription) return UserSegmentType.SUBSCRIPTION_USER;
  if (companyMember) return UserSegmentType.OFFICE_CLIENT;
  if (streak && streak.currentStreak >= 2) return UserSegmentType.STREAK_USER;

  const now = new Date();
  const lastOrder = orders[0];
  if (!lastOrder) return null; // no orders — not segmented

  const lastDate = lastOrder.deliveryDate;
  const daysSince = Math.floor((now.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000));
  const firstOrderCreated = firstOrder?.createdAt ?? lastOrder.createdAt;
  const daysSinceFirst = Math.floor((now.getTime() - firstOrderCreated.getTime()) / (24 * 60 * 60 * 1000));

  if (daysSinceFirst <= NEW_USER_DAYS) return UserSegmentType.NEW_USER;
  if (daysSince <= ACTIVE_DAYS) return UserSegmentType.ACTIVE_USER;
  if (daysSince > LOST_DAYS) return UserSegmentType.LOST_USER;
  return UserSegmentType.ACTIVE_USER;
}

export async function getUsersBySegment(segment: UserSegmentType): Promise<{ userId: string; phone: string }[]> {
  const rows = await prisma.userSegment.findMany({
    where: { segment },
    include: { user: { select: { id: true, phone: true } } },
  });
  return rows.map((r) => ({ userId: r.user.id, phone: r.user.phone }));
}
