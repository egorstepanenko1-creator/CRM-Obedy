import { EventType, OrderStatus, OrderSource } from '@prisma/client';
import { prisma } from '../../prisma/client';

const utcDayStart = (d: Date) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
const addDays = (d: Date, n: number) =>
  new Date(d.getTime() + n * 24 * 60 * 60 * 1000);

/**
 * Campaign summary: same 7-day window for emitted vs returned (honest conversion),
 * returned revenue only after reactivation event (no permanent tag skew).
 */
export async function getCampaignsSummary() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const dateKey = now.toISOString().slice(0, 10);
  const campaignKeyToday = `sleeping_7_${dateKey}`;

  // Today: emitted for sleeping_7 (for "today's campaign volume")
  const sleepingEventsToday = await prisma.eventLog.findMany({
    where: {
      type: EventType.CUSTOMER_SLEEPING_DETECTED,
      createdAt: { gte: todayStart },
    },
    select: { payload: true },
  });
  const sleeping7EmittedToday = sleepingEventsToday.filter(
    (e) => (e.payload as { campaignKey?: string })?.campaignKey === campaignKeyToday
  ).length;

  // Last 7 days: emitted (any sleeping campaign) — same window as returned
  const emittedLast7Days = await prisma.eventLog.count({
    where: {
      type: EventType.CUSTOMER_SLEEPING_DETECTED,
      createdAt: { gte: sevenDaysAgo },
    },
  });

  const reactivatedLast7 = await prisma.eventLog.findMany({
    where: {
      type: EventType.CUSTOMER_REACTIVATED,
      createdAt: { gte: sevenDaysAgo },
    },
    select: { userId: true, createdAt: true },
  });
  const returnedLast7Days = reactivatedLast7.length;

  // Per user: latest reactivation time in the window (event.createdAt = reactivatedAt)
  const reactivatedAtByUser = new Map<string, Date>();
  for (const e of reactivatedLast7) {
    if (!e.userId) continue;
    const existing = reactivatedAtByUser.get(e.userId);
    if (!existing || e.createdAt > existing) {
      reactivatedAtByUser.set(e.userId, e.createdAt);
    }
  }

  // Revenue only from orders after each user's reactivatedAt, within the 7-day window
  let returnedRevenueLast7 = 0;
  for (const [userId, reactivatedAt] of reactivatedAtByUser) {
    const from = reactivatedAt > sevenDaysAgo ? reactivatedAt : sevenDaysAgo;
    const orders = await prisma.order.findMany({
      where: {
        userId,
        status: { in: ['CONFIRMED', 'DELIVERED'] },
        createdAt: { gte: from, lte: now },
      },
      select: { totalPrice: true },
    });
    returnedRevenueLast7 += orders.reduce((s, o) => s + o.totalPrice, 0);
  }

  const conversionPercent =
    emittedLast7Days > 0 ? (returnedLast7Days / emittedLast7Days) * 100 : null;

  return {
    sleeping7EmittedToday,
    emittedLast7Days,
    returnedLast7Days,
    conversionPercent,
    returnedRevenueLast7Days: returnedRevenueLast7,
    period: { from: sevenDaysAgo.toISOString(), to: now.toISOString() },
  };
}

/** Financial sanity: one query to answer "how much yesterday, margin, bonuses, cancelled". */
export async function getFinanceSummary(dateKey?: string) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const key = dateKey ?? `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const dayStart = new Date(key + 'T00:00:00.000Z');

  const ordersYesterday = await prisma.order.findMany({
    where: {
      deliveryDate: dayStart,
      status: { in: ['CONFIRMED', 'DELIVERED'] },
    },
    select: {
      totalPrice: true,
      grossMargin: true,
      companyId: true,
      companyCoveredAmount: true,
    },
  });

  const revenueYesterday = ordersYesterday.reduce((s, o) => s + o.totalPrice, 0);
  const b2cRevenue = ordersYesterday.filter((o) => !o.companyId).reduce((s, o) => s + o.totalPrice, 0);
  const b2bRevenue = ordersYesterday.filter((o) => o.companyId != null).reduce((s, o) => s + o.totalPrice, 0);
  const grossMarginYesterday = ordersYesterday.reduce((s, o) => s + (o.grossMargin ?? 0), 0);

  const ledgerYesterday = await prisma.companyBonusLedger.aggregate({
    where: { deliveryDate: dayStart },
    _sum: { bonusEarned: true },
  });
  const bonusesAccrued = ledgerYesterday._sum.bonusEarned ?? 0;

  const cancelledYesterday = await prisma.order.count({
    where: {
      deliveryDate: dayStart,
      status: 'CANCELLED',
    },
  });

  const now = new Date();
  const sevenDaysAgoStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 7, 0, 0, 0, 0));
  const cancelledLast7 = await prisma.order.count({
    where: {
      status: 'CANCELLED',
      deliveryDate: { gte: sevenDaysAgoStart },
    },
  });

  return {
    date: key,
    revenueYesterday,
    b2cRevenue,
    b2bRevenue,
    grossMarginYesterday,
    bonusesAccrued,
    cancelledYesterday,
    cancelledLast7,
    ordersCountYesterday: ordersYesterday.length,
  };
}

/** CEO overview: metrics for dashboard (orders, users, sources, extras). */
export async function getOverviewSummary() {
  const now = new Date();
  const todayStart = utcDayStart(now);
  const todayEnd = addDays(todayStart, 1);
  const sevenDaysAgo = addDays(todayStart, -7);
  const thirtyDaysAgo = addDays(todayStart, -30);

  // 1. Orders today (by slot)
  const ordersToday = await prisma.order.findMany({
    where: {
      deliveryDate: { gte: todayStart, lt: todayEnd },
      status: { in: [OrderStatus.NEW, OrderStatus.CONFIRMED, OrderStatus.DELIVERED] },
    },
    select: {
      id: true,
      deliverySlotId: true,
      totalPrice: true,
      source: true,
      companyId: true,
      deliverySlot: { select: { name: true } },
    },
  });
  const ordersTodayBySlot = ordersToday.reduce<Record<string, number>>((acc, o) => {
    const name = o.deliverySlot?.name ?? o.deliverySlotId;
    acc[name] = (acc[name] ?? 0) + 1;
    return acc;
  }, {});

  // 2. Revenue today
  const revenueToday = ordersToday.reduce((s, o) => s + o.totalPrice, 0);

  // 3–5. Last 7 days: orders count, revenue, and per-day for charts
  const orders7d = await prisma.order.findMany({
    where: {
      deliveryDate: { gte: sevenDaysAgo, lt: todayEnd },
      status: { in: [OrderStatus.CONFIRMED, OrderStatus.DELIVERED] },
    },
    select: { id: true, deliveryDate: true, totalPrice: true, userId: true, source: true, companyId: true },
  });
  const ordersByDay: Record<string, { count: number; revenue: number }> = {};
  for (let i = 0; i < 7; i++) {
    const d = addDays(sevenDaysAgo, i);
    const key = d.toISOString().slice(0, 10);
    ordersByDay[key] = { count: 0, revenue: 0 };
  }
  for (const o of orders7d) {
    const key = utcDayStart(o.deliveryDate).toISOString().slice(0, 10);
    if (!ordersByDay[key]) ordersByDay[key] = { count: 0, revenue: 0 };
    ordersByDay[key].count += 1;
    ordersByDay[key].revenue += o.totalPrice;
  }
  const ordersLast7Days = Object.entries(ordersByDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, count: v.count, revenue: v.revenue }));
  const totalOrders7d = orders7d.length;
  const totalRevenue7d = orders7d.reduce((s, o) => s + o.totalPrice, 0);
  const avgCheck7d = totalOrders7d > 0 ? Math.round(totalRevenue7d / totalOrders7d) : 0;

  // Users
  const totalUsers = await prisma.user.count();
  const newUsers7d = await prisma.user.count({
    where: { createdAt: { gte: sevenDaysAgo } },
  });

  // Active & repeat buyers 30d
  const orders30dByUser = await prisma.order.groupBy({
    by: ['userId'],
    where: {
      deliveryDate: { gte: thirtyDaysAgo, lt: todayEnd },
      status: { in: [OrderStatus.CONFIRMED, OrderStatus.DELIVERED] },
      userId: { not: null },
    },
    _count: { id: true },
  });
  const activeBuyers30d = orders30dByUser.length;
  const repeatBuyers = orders30dByUser.filter((g) => g._count.id >= 2).length;
  const repeatBuyers30dPercent =
    activeBuyers30d > 0 ? Math.round((repeatBuyers / activeBuyers30d) * 100) : 0;

  // Orders by source (7d, marketing attribution)
  const ordersBySource7d = orders7d.reduce<Record<string, number>>((acc, o) => {
    let label: string;
    if (o.companyId) {
      label = 'COMPANY';
    } else if (o.source === OrderSource.VK) {
      label = 'VK';
    } else if (o.source === OrderSource.PWA) {
      label = 'PWA';
    } else {
      label = 'UNKNOWN';
    }
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {});

  // Extras: share of orders with EXTRA items + revenue from extras (7d)
  const orderIds7d = orders7d.map((o) => o.id);
  const extraItems7d = orderIds7d.length
    ? await prisma.orderItem.findMany({
        where: { orderId: { in: orderIds7d }, categorySnapshot: 'EXTRA' },
        select: { orderId: true, priceSnapshot: true, quantity: true },
      })
    : [];
  const ordersWithExtras = new Set<string>();
  let extrasRevenue7d = 0;
  for (const item of extraItems7d) {
    ordersWithExtras.add(item.orderId);
    extrasRevenue7d += (item.priceSnapshot ?? 0) * item.quantity;
  }
  const extrasOrdersCount = ordersWithExtras.size;
  const extrasSharePercent7d =
    totalOrders7d > 0 ? Math.round((extrasOrdersCount / totalOrders7d) * 100) : 0;

  // Company orders today
  const companyOrdersToday = ordersToday.filter((o) => o.companyId != null).length;

  return {
    ordersToday: ordersToday.length,
    ordersTodayBySlot,
    revenueToday,
    avgCheck7d,
    ordersLast7Days,
    totalOrders7d,
    totalRevenue7d,
    totalUsers,
    newUsers7d,
    activeBuyers30d,
    repeatBuyers30dPercent,
    ordersBySource7d,
    companyOrdersToday,
    extrasSharePercent7d,
    extrasRevenue7d,
  };
}
