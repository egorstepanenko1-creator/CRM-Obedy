import { prisma } from '../../prisma/client';
import { dateKeyToUtcDayRange, dateKeyToUtcMidnight, dateToDateKey } from '../../utils/date';

export async function exportOrders(dateKey?: string, cityId?: string) {
  const date = dateKey ?? dateToDateKey(new Date());
  const { start, end } = dateKeyToUtcDayRange(date);
  const where: { deliveryDate: { gte: Date; lt: Date }; cityId?: string } = {
    deliveryDate: { gte: start, lt: end },
  };
  if (cityId) where.cityId = cityId;
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      deliveryDate: true,
      cityId: true,
      deliverySlotId: true,
      customerName: true,
      phone: true,
      address: true,
      status: true,
      totalPrice: true,
      createdAt: true,
    },
  });
  return { date, orders };
}

export async function exportMarketing(limit = 500) {
  const events = await prisma.marketingEvent.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      type: true,
      templateCode: true,
      usersTargeted: true,
      ordersGenerated: true,
      createdAt: true,
    },
  });
  return { events };
}

export async function exportPurchases(dateKey?: string) {
  const date = dateKey ?? dateToDateKey(new Date());
  const prices = await prisma.supplierPrice.findMany({
    where: {
      date: dateKeyToUtcMidnight(date),
    },
    include: {
      supplier: { select: { name: true } },
      ingredient: { select: { name: true, unit: true } },
    },
    orderBy: [{ ingredientId: 'asc' }, { price: 'asc' }],
  });
  return {
    date,
    rows: prices.map((p) => ({
      supplierName: p.supplier.name,
      ingredientName: p.ingredient.name,
      unit: p.unit,
      price: p.price / 100,
    })),
  };
}
