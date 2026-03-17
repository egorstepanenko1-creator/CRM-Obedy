import { prisma } from '../../prisma/client';
import { dateKeyToUtcMidnight } from '../../utils/date';
import type { ProductionQuery, ProductionSlotBody } from './production.dto';
import { OrderStatus } from '@prisma/client';

const CAPACITY_ORDER_STATUSES: OrderStatus[] = [OrderStatus.NEW, OrderStatus.CONFIRMED];

export type ProductionSlotRow = {
  slotId: string;
  slotName: string;
  startTime: string;
  endTime: string;
  ordersCount: number;
  status: 'OPEN' | 'FROZEN' | 'DONE';
};

export async function getProductionRuns(query: ProductionQuery): Promise<ProductionSlotRow[]> {
  const date = dateKeyToUtcMidnight(query.date);
  const slots = await prisma.deliverySlot.findMany({
    where: { cityId: query.cityId, isActive: true },
    orderBy: { startTime: 'asc' },
  });
  const [counts, runs] = await Promise.all([
    prisma.order.groupBy({
      by: ['deliverySlotId'],
      where: {
        cityId: query.cityId,
        deliveryDate: date,
        status: { in: CAPACITY_ORDER_STATUSES },
      },
      _count: { id: true },
    }),
    prisma.productionRun.findMany({
      where: { cityId: query.cityId, date },
    }),
  ]);
  const countBySlot = new Map(counts.map((c) => [c.deliverySlotId, c._count.id]));
  const runBySlot = new Map(runs.map((r) => [r.deliverySlotId, r]));

  return slots.map((s) => {
    const run = runBySlot.get(s.id);
    return {
      slotId: s.id,
      slotName: s.name,
      startTime: s.startTime,
      endTime: s.endTime,
      ordersCount: countBySlot.get(s.id) ?? 0,
      status: (run?.status ?? 'OPEN') as 'OPEN' | 'FROZEN' | 'DONE',
    };
  });
}

export async function freezeProductionSlot(body: ProductionSlotBody): Promise<void> {
  const date = dateKeyToUtcMidnight(body.date);
  await prisma.productionRun.upsert({
    where: {
      cityId_date_deliverySlotId: {
        cityId: body.cityId,
        date,
        deliverySlotId: body.slotId,
      },
    },
    update: { status: 'FROZEN', frozenAt: new Date() },
    create: {
      cityId: body.cityId,
      date,
      deliverySlotId: body.slotId,
      status: 'FROZEN',
      frozenAt: new Date(),
    },
  });
}

export async function unfreezeProductionSlot(body: ProductionSlotBody): Promise<void> {
  const date = dateKeyToUtcMidnight(body.date);
  await prisma.productionRun.upsert({
    where: {
      cityId_date_deliverySlotId: {
        cityId: body.cityId,
        date,
        deliverySlotId: body.slotId,
      },
    },
    update: { status: 'OPEN', frozenAt: null },
    create: {
      cityId: body.cityId,
      date,
      deliverySlotId: body.slotId,
      status: 'OPEN',
    },
  });
}

export async function doneProductionSlot(body: ProductionSlotBody): Promise<void> {
  const date = dateKeyToUtcMidnight(body.date);
  await prisma.productionRun.upsert({
    where: {
      cityId_date_deliverySlotId: {
        cityId: body.cityId,
        date,
        deliverySlotId: body.slotId,
      },
    },
    update: { status: 'DONE' },
    create: {
      cityId: body.cityId,
      date,
      deliverySlotId: body.slotId,
      status: 'DONE',
    },
  });
}
