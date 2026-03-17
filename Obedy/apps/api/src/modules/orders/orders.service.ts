import { DishCategory, EventType, OrderStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateKeyToUtcDayRange, dateKeyToUtcMidnight } from '../../utils/date';
import type { AdminEventsQuery, AdminKitchenLoadQuery } from './orders.dto';
import { AdminKitchenQuery, AdminOrdersQuery, KitchenDailyPlanQuery, KitchenPreparedBody } from './orders.dto';

const CAPACITY_ORDER_STATUSES: OrderStatus[] = [OrderStatus.NEW, OrderStatus.CONFIRMED];
import { emitEvent } from '../events/events.service';
import { markReturnedIfSleeping } from '../customers/customers.service';
import { recalcCompanyBonusForOrder } from '../companies/companies.service';

export const getAdminOrders = async (query: AdminOrdersQuery) => {
  const deliveryDate = dateKeyToUtcMidnight(query.date);

  const orders = await prisma.order.findMany({
    where: {
      cityId: query.cityId,
      deliverySlotId: query.slotId,
      deliveryDate,
      status: query.status ? (query.status as OrderStatus) : undefined,
    },
    orderBy: [
      {
        createdAt: 'asc',
      },
    ],
    include: {
      items: {
        include: {
          dish: true,
        },
      },
      payments: true,
    },
  });

  return orders.map((o) => ({
    id: o.id,
    customerName: o.customerName,
    phone: o.phone,
    address: o.address,
    comment: o.comment,
    status: o.status,
    isSubscription: o.isSubscription,
    source: o.source,
    companyId: o.companyId ?? undefined,
    companyBillingModel: o.companyBillingModelSnapshot ?? undefined,
    companyCoveredAmount: o.companyCoveredAmount,
    employeePayAmount: o.employeePayAmount,
    companyBonusEligible: o.companyBonusEligible,
    totalPrice: o.totalPrice,
    foodCost: o.foodCost,
    grossMargin: o.grossMargin,
    createdAt: o.createdAt,
    items: o.items.map((i) => ({
      id: i.id,
      dishId: i.dishId,
      name: i.nameSnapshot,
      category: (i.categorySnapshot ?? i.dish.category) as string,
      quantity: i.quantity,
    })),
  }));
};

export const getKitchenAggregation = async (query: AdminKitchenQuery) => {
  const deliveryDate = dateKeyToUtcMidnight(query.date);

  const orders = await prisma.order.findMany({
    where: {
      cityId: query.cityId,
      deliverySlotId: query.slotId,
      deliveryDate,
      status: {
        in: [OrderStatus.NEW, OrderStatus.CONFIRMED],
      },
    },
    include: {
      items: {
        include: {
          dish: true,
        },
      },
    },
  });

  const orderedByDish = new Map<string, number>();
  for (const order of orders) {
    for (const item of order.items) {
      orderedByDish.set(item.dishId, (orderedByDish.get(item.dishId) ?? 0) + item.quantity);
    }
  }

  const [menuDay, preparedRows] = await Promise.all([
    prisma.menuDay.findUnique({
      where: { cityId_date: { cityId: query.cityId, date: deliveryDate } },
      include: {
        items: {
          include: { dish: true },
          orderBy: [{ position: 'asc' }, { dish: { name: 'asc' } }],
        },
      },
    }),
    prisma.kitchenPrepared.findMany({
      where: { cityId: query.cityId, date: deliveryDate },
      select: { dishId: true, preparedQty: true },
    }),
  ]);

  const preparedByDish = new Map<string, number>();
  for (const row of preparedRows) {
    preparedByDish.set(row.dishId, row.preparedQty);
  }

  if (menuDay) {
    return menuDay.items.map((mi) => {
      const ordered = orderedByDish.get(mi.dishId) ?? 0;
      const prepared = preparedByDish.get(mi.dishId) ?? 0;
      const remaining = Math.max(0, ordered - prepared);
      return {
        menuDayItemId: mi.id,
        dishId: mi.dishId,
        name: mi.dish.name,
        category: mi.dish.category,
        totalQty: ordered,
        preparedQty: prepared,
        remainingQty: remaining,
        isStopped: mi.isStopped,
      };
    });
  }

  const dishTotals = new Map<
    string,
    {
      dishId: string;
      name: string;
      category: DishCategory;
      totalQty: number;
    }
  >();
  for (const order of orders) {
    for (const item of order.items) {
      const existing = dishTotals.get(item.dishId);
      if (!existing) {
        dishTotals.set(item.dishId, {
          dishId: item.dishId,
          name: item.nameSnapshot,
          category: item.dish.category,
          totalQty: item.quantity,
        });
      } else {
        existing.totalQty += item.quantity;
      }
    }
  }

  return Array.from(dishTotals.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => {
      const ordered = d.totalQty;
      const prepared = preparedByDish.get(d.dishId) ?? 0;
      const remaining = Math.max(0, ordered - prepared);
      return {
        menuDayItemId: undefined,
        dishId: d.dishId,
        name: d.name,
        category: d.category,
        totalQty: ordered,
        preparedQty: prepared,
        remainingQty: remaining,
        isStopped: false,
      };
    });
};

/** Загрузка по слотам на дату: количество заказов (NEW+CONFIRMED) и модификатор цены. */
export const getKitchenLoad = async (query: AdminKitchenLoadQuery) => {
  const { start, end } = dateKeyToUtcDayRange(query.date);
  const slots = await prisma.deliverySlot.findMany({
    where: { cityId: query.cityId, isActive: true },
    orderBy: { startTime: 'asc' },
  });
  const counts = await prisma.order.groupBy({
    by: ['deliverySlotId'],
    where: {
      cityId: query.cityId,
      deliveryDate: { gte: start, lt: end },
      status: { in: CAPACITY_ORDER_STATUSES },
    },
    _count: { id: true },
  });
  const bySlot = new Map(counts.map((c) => [c.deliverySlotId, c._count.id]));
  return slots.map((s) => ({
    slotId: s.id,
    slotName: s.name,
    startTime: s.startTime,
    endTime: s.endTime,
    ordersCount: bySlot.get(s.id) ?? 0,
    priceModifier: s.priceModifier ?? 0,
  }));
};

export const updateKitchenPrepared = async (body: KitchenPreparedBody) => {
  const date = dateKeyToUtcMidnight(body.date);
  const row = await prisma.kitchenPrepared.upsert({
    where: {
      cityId_dishId_date: {
        cityId: body.cityId,
        dishId: body.dishId,
        date,
      },
    },
    update: { preparedQty: body.preparedQty },
    create: {
      cityId: body.cityId,
      dishId: body.dishId,
      date,
      preparedQty: body.preparedQty,
    },
  });
  return { dishId: row.dishId, date: body.date, preparedQty: row.preparedQty };
};

/** План на день для комнаты кухни: блюда + ингредиенты по рецептам. */
export const getKitchenDailyPlan = async (query: KitchenDailyPlanQuery) => {
  const date = dateKeyToUtcMidnight(query.date);

  const planDay = await prisma.menuPlanDay.findUnique({
    where: {
      cityId_date: { cityId: query.cityId, date },
    },
    include: {
      slots: {
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
        include: {
          dish: {
            include: {
              recipe: {
                include: {
                  ingredients: {
                    include: { ingredient: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (planDay) {
    const dishes = planDay.slots.map((slot) => ({
      dishId: slot.dish.id,
      name: slot.dish.name,
      category: slot.dish.category,
      sortOrder: slot.sortOrder,
      weightGrams: slot.dish.weightGrams ?? undefined,
      instructions: slot.dish.recipe?.instructions ?? undefined,
      ingredients: (slot.dish.recipe?.ingredients ?? []).map((ri) => ({
        name: ri.ingredient.name,
        unit: ri.ingredient.unit,
        quantityPerPortion: ri.quantityPerPortion,
      })),
    }));
    return { date: query.date, cityId: query.cityId, source: 'matrix' as const, dishes };
  }

  // Fallback: блюда из любого меню на эту дату (без рецептов)
  const menu = await prisma.menu.findFirst({
    where: { cityId: query.cityId, date },
    include: {
      items: {
        where: { isAvailable: true },
        include: { dish: true },
        orderBy: [{ sortOrder: 'asc' }],
      },
    },
  });

  if (!menu) {
    return { date: query.date, cityId: query.cityId, source: 'none' as const, dishes: [] };
  }

  const dishes = menu.items.slice(0, 6).map((item, idx) => ({
    dishId: item.dish.id,
    name: item.dish.name,
    category: item.dish.category,
    sortOrder: idx + 1,
    weightGrams: item.dish.weightGrams ?? undefined,
    ingredients: [] as { name: string; unit: string; quantityPerPortion: number }[],
  }));

  return { date: query.date, cityId: query.cityId, source: 'menu' as const, dishes };
};

export const updateOrderStatus = async (params: {
  orderId: string;
  newStatus: OrderStatus;
  changedByUserId: string;
}) => {
  const { orderId, newStatus, changedByUserId } = params;

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    const oldStatus = order.status;

    if (oldStatus === newStatus) {
      return order;
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        changedByUserId,
        oldStatus,
        newStatus,
      },
    });

    return updated;
  });

  await emitEvent({
    type: EventType.ORDER_STATUS_CHANGED,
    payload: {
      orderId: result.id,
      status: result.status,
      ...(result.companyId && { companyId: result.companyId }),
    },
    userId: params.changedByUserId,
    orderId: result.id,
  });

  if (
    result.userId &&
    (result.status === OrderStatus.CONFIRMED || result.status === OrderStatus.DELIVERED)
  ) {
    await markReturnedIfSleeping(result.userId).catch(() => {});
  }

  if (
    result.companyId &&
    (result.status === OrderStatus.CONFIRMED || result.status === OrderStatus.DELIVERED)
  ) {
    await recalcCompanyBonusForOrder(result.id).catch(() => {});
  }

  return result;
};

export const getAdminSlots = async () => {
  const slots = await prisma.deliverySlot.findMany({
    where: { isActive: true },
    include: { city: { select: { id: true, name: true } } },
    orderBy: [{ cityId: 'asc' }, { name: 'asc' }],
  });
  return slots.map((s) => ({
    id: s.id,
    cityId: s.cityId,
    cityName: s.city.name,
    name: s.name,
    cutoffTime: s.cutoffTime,
    startTime: s.startTime,
    endTime: s.endTime,
    maxOrdersPerDay: s.maxOrdersPerDay,
    priceModifier: s.priceModifier ?? 0,
    incentiveType: s.incentiveType,
    incentiveLabel: s.incentiveLabel ?? undefined,
  }));
};

export const updateSlot = async (
  slotId: string,
  body: {
    maxOrdersPerDay?: number | null;
    priceModifier?: number;
    incentiveType?: 'NONE' | 'FREE_DELIVERY' | 'BONUS';
    incentiveLabel?: string | null;
  }
) => {
  const data: Record<string, unknown> = {};
  if (body.maxOrdersPerDay !== undefined) data.maxOrdersPerDay = body.maxOrdersPerDay;
  if (body.priceModifier !== undefined) data.priceModifier = body.priceModifier;
  if (body.incentiveType !== undefined) data.incentiveType = body.incentiveType;
  if (body.incentiveLabel !== undefined) data.incentiveLabel = body.incentiveLabel;
  const slot = await prisma.deliverySlot.update({
    where: { id: slotId },
    data: data as Parameters<typeof prisma.deliverySlot.update>[0]['data'],
  });
  return slot;
};

export const getAdminEvents = async (query: AdminEventsQuery) => {
  const limit = query.limit ?? 50;
  const where: Prisma.EventLogWhereInput = {};

  if (query.status === 'pending') {
    where.processedAt = null;
  } else if (query.status === 'processed') {
    where.processedAt = { not: null };
  }

  if (query.eventType) {
    where.type = query.eventType as EventType;
  }

  if (query.date) {
    const dayStart = new Date(query.date + 'T00:00:00.000Z');
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    where.createdAt = { gte: dayStart, lt: dayEnd };
  }

  if (query.cursor) {
    const underscoreIdx = query.cursor.indexOf('_');
    if (underscoreIdx > 0 && underscoreIdx < query.cursor.length - 1) {
      const cursorDate = query.cursor.slice(0, underscoreIdx);
      const cursorId = query.cursor.slice(underscoreIdx + 1);
      const cursorCreatedAt = new Date(cursorDate);
      if (!Number.isNaN(cursorCreatedAt.getTime()) && cursorId) {
        where.OR = [
          { createdAt: { lt: cursorCreatedAt } },
          { createdAt: cursorCreatedAt, id: { lt: cursorId } },
        ];
      }
    }
  }

  const events = await prisma.eventLog.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    select: {
      id: true,
      type: true,
      createdAt: true,
      processedAt: true,
      orderId: true,
      payload: true,
    },
  });

  const hasMore = events.length > limit;
  const items = hasMore ? events.slice(0, limit) : events;
  const last = items[items.length - 1];
  const nextCursor =
    hasMore && last
      ? `${last.createdAt.toISOString()}_${last.id}`
      : null;

  return {
    events: items.map((e) => ({
      id: e.id,
      eventType: e.type,
      status: e.processedAt ? ('processed' as const) : ('pending' as const),
      createdAt: e.createdAt,
      processedAt: e.processedAt ?? undefined,
      orderId: e.orderId ?? undefined,
      retries: 0,
    })),
    nextCursor,
  };
};

