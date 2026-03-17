import {
  BillingModel,
  DishCategory,
  EventType,
  OrderStatus,
  CustomerSource,
  LineType,
  OrderSource,
  BoxPricing,
} from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateKeyToUtcDayRange, dateKeyToUtcMidnight, dateToDateKey } from '../../utils/date';
import { getEffectiveCapacity } from '../../config/capacity';
import { PublicCreateOrderInput, PublicMenuQuery, SubscriptionLeadInput } from './public.dto';
import { normalizePhone } from '../../utils/phone';
import { emitEvent } from '../events/events.service';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Order statuses that count towards capacity (remaining slots)
export const CAPACITY_ORDER_STATUSES: OrderStatus[] = [OrderStatus.NEW, OrderStatus.CONFIRMED];

export const getPublicPromos = async () => {
  const now = new Date();
  const banners = await prisma.promoBanner.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startDate: null }, { startDate: { lte: now } }] },
        { OR: [{ endDate: null }, { endDate: { gte: now } }] },
      ],
    },
    orderBy: { position: 'asc' },
    select: {
      id: true,
      title: true,
      description: true,
      imageUrl: true,
      linkUrl: true,
      position: true,
    },
  });
  return banners;
};

export const getPublicMenu = async (query: PublicMenuQuery) => {
  const { start: dateStart, end: dateEnd } = dateKeyToUtcDayRange(query.date);

  const [city, slot, boxPricing, menuDay] = await Promise.all([
    prisma.city.findUnique({ where: { id: query.cityId } }),
    prisma.deliverySlot.findUnique({ where: { id: query.slotId } }),
    prisma.boxPricing.findUnique({
      where: {
        cityId_deliverySlotId: {
          cityId: query.cityId,
          deliverySlotId: query.slotId,
        },
      },
    }),
    prisma.menuDay.findFirst({
      where: {
        cityId: query.cityId,
        date: { gte: dateStart, lt: dateEnd },
      },
      include: {
        items: {
          where: { dish: { isActive: true } },
          include: { dish: true },
          orderBy: [{ position: 'asc' }, { dish: { name: 'asc' } }],
        },
      },
    }),
  ]);

  if (!city || !slot) {
    return null;
  }

  const categories: Record<DishCategory, unknown[]> = {
    SOUP: [],
    MAIN: [],
    SALAD: [],
    EXTRA: [],
  };

  if (menuDay) {
    for (const mi of menuDay.items) {
      const d = mi.dish;
      categories[d.category].push({
        id: d.id,
        name: d.name,
        category: d.category,
        price: mi.price,
        weightGrams: d.weightGrams ?? undefined,
        lineType: d.lineType,
        description: d.description,
        calories: d.calories,
        imageUrl: d.photoUrl,
        photoUrl: d.photoUrl,
        isAvailable: mi.isAvailable && d.isActive && !mi.isStopped,
        isStopped: mi.isStopped,
      });
    }
    return {
      date: query.date,
      city: { id: city.id, name: city.name },
      slot: {
        id: slot.id,
        name: slot.name,
        cutoffTime: slot.cutoffTime,
        startTime: slot.startTime,
        endTime: slot.endTime,
      },
      boxPricing: boxPricing ? { price: boxPricing.price } : null,
      categories,
    };
  }

  // Fallback: legacy Menu (cityId + slotId + date)
  let menu = await prisma.menu.findFirst({
    where: {
      cityId: query.cityId,
      deliverySlotId: query.slotId,
      date: { gte: dateStart, lt: dateEnd },
    },
    include: {
      items: {
        where: { isAvailable: true, dish: { isActive: true } },
        include: { dish: true },
        orderBy: [{ sortOrder: 'asc' }, { dish: { name: 'asc' } }],
      },
    },
  });
  if (!menu) {
    const prevStart = new Date(dateStart.getTime() - ONE_DAY_MS);
    menu = await prisma.menu.findFirst({
      where: {
        cityId: query.cityId,
        deliverySlotId: query.slotId,
        date: { gte: prevStart, lt: dateStart },
      },
      include: {
        items: {
          where: { isAvailable: true, dish: { isActive: true } },
          include: { dish: true },
          orderBy: [{ sortOrder: 'asc' }, { dish: { name: 'asc' } }],
        },
      },
    });
  }
  if (!menu) return null;

  const seenByCategory: Record<DishCategory, Set<string>> = {
    SOUP: new Set(),
    MAIN: new Set(),
    SALAD: new Set(),
    EXTRA: new Set(),
  };
  for (const item of menu.items) {
    const dish = item.dish;
    if (seenByCategory[dish.category].has(dish.id)) continue;
    seenByCategory[dish.category].add(dish.id);
    categories[dish.category].push({
      id: dish.id,
      name: dish.name,
      category: dish.category,
      price: dish.price,
      weightGrams: dish.weightGrams ?? undefined,
      lineType: dish.lineType,
      description: dish.description,
      calories: dish.calories,
      imageUrl: dish.photoUrl,
      photoUrl: dish.photoUrl,
      isAvailable: item.isAvailable && dish.isActive,
    });
  }
  const coreCategories: DishCategory[] = [DishCategory.SOUP, DishCategory.MAIN, DishCategory.SALAD];
  for (const cat of coreCategories) {
    (categories[cat] as unknown[]) = (categories[cat] as unknown[]).slice(0, 2);
  }

  return {
    date: query.date,
    city: { id: city.id, name: city.name },
    slot: {
      id: slot.id,
      name: slot.name,
      cutoffTime: slot.cutoffTime,
      startTime: slot.startTime,
      endTime: slot.endTime,
    },
    boxPricing: boxPricing ? { price: boxPricing.price } : null,
    categories,
  };
};

export const getPublicCities = async () => {
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });

  return cities.map((c) => ({
    id: c.id,
    name: c.name,
  }));
};

export const getPublicSlots = async (cityId: string, dateKey?: string) => {
  const slots = await prisma.deliverySlot.findMany({
    where: {
      cityId,
      isActive: true,
    },
    orderBy: { name: 'asc' },
  });

  if (!dateKey) {
    return slots.map((s) => ({
      id: s.id,
      name: s.name,
      cutoffTime: s.cutoffTime,
      startTime: s.startTime,
      endTime: s.endTime,
      priceModifier: s.priceModifier ?? 0,
      incentiveType: s.incentiveType,
      incentiveLabel: s.incentiveLabel ?? undefined,
    }));
  }

  const { start: dayStart, end: dayEnd } = dateKeyToUtcDayRange(dateKey);
  const slotsWithCapacity = await Promise.all(
    slots.map(async (s) => {
      let remaining: number | null = null;
      if (s.maxOrdersPerDay != null) {
        const count = await prisma.order.count({
          where: {
            deliverySlotId: s.id,
            deliveryDate: { gte: dayStart, lt: dayEnd },
            status: { in: CAPACITY_ORDER_STATUSES },
          },
        });
        const { remaining: rem } = getEffectiveCapacity(s.maxOrdersPerDay, count, dateKey);
        remaining = rem;
      }
      return {
        id: s.id,
        name: s.name,
        cutoffTime: s.cutoffTime,
        startTime: s.startTime,
        endTime: s.endTime,
        priceModifier: s.priceModifier ?? 0,
        maxOrdersPerDay: s.maxOrdersPerDay ?? undefined,
        remaining: remaining ?? undefined,
        remainingCapacity: remaining ?? undefined,
        incentiveType: s.incentiveType,
        incentiveLabel: s.incentiveLabel ?? undefined,
      };
    })
  );
  return slotsWithCapacity;
};

type PricedItem = {
  dishId: string;
  quantity: number;
  category: DishCategory;
  lineType: LineType;
  name: string;
  price: number;
  costPrice: number;
};

export type PricingPreview = {
  totalPrice: number;
  foodCost: number;
  grossMargin: number;
  boxPricingApplied: boolean;
  boxPrice: number | null;
  minOrderMet: boolean;
};

export const calculateOrderPricing = (
  items: PricedItem[],
  boxPricing: BoxPricing | null,
  applyBoxRequested: boolean,
): PricingPreview => {
  let totalPrice = 0;
  let foodCost = 0;
  let boxPricingApplied = false;
  let boxPrice: number | null = null;

  const hasSoup = items.some((i) => i.category === DishCategory.SOUP);
  const hasMain = items.some((i) => i.category === DishCategory.MAIN);
  const hasSalad = items.some((i) => i.category === DishCategory.SALAD);

  const canApplyBox = hasSoup && hasMain && hasSalad && !!boxPricing;

  if (applyBoxRequested && canApplyBox && boxPricing) {
    boxPricingApplied = true;
    boxPrice = boxPricing.price;
    totalPrice += boxPricing.price;

    for (const item of items) {
      foodCost += item.costPrice * item.quantity;
    }

    for (const item of items) {
      if (item.category === DishCategory.EXTRA) {
        totalPrice += item.price * item.quantity;
      }
    }
  } else {
    for (const item of items) {
      totalPrice += item.price * item.quantity;
      foodCost += item.costPrice * item.quantity;
    }
  }

  const grossMargin = totalPrice - foodCost;
  const minOrderMet = totalPrice >= 300;

  return {
    totalPrice,
    foodCost,
    grossMargin,
    boxPricingApplied,
    boxPrice,
    minOrderMet,
  };
};

export const createPublicOrder = async (
  input: PublicCreateOrderInput,
  options?: { source?: CustomerSource },
) => {
  // Prevent creating orders in the past (by date key)
  const todayKey = dateToDateKey(new Date());
  if (input.deliveryDate < todayKey) {
    const error = new Error('Delivery date cannot be in the past');
    // @ts-expect-error custom code
    error.code = 'INVALID_DELIVERY_DATE';
    throw error;
  }

  const deliveryDate = dateKeyToUtcMidnight(input.deliveryDate);
  const phone = normalizePhone(input.phone);

  const [city, slot, menuDay, menu, boxPricing, productionRun] = await Promise.all([
    prisma.city.findUnique({ where: { id: input.cityId } }),
    prisma.deliverySlot.findUnique({ where: { id: input.slotId } }),
    prisma.menuDay.findUnique({
      where: { cityId_date: { cityId: input.cityId, date: deliveryDate } },
      include: {
        items: {
          where: { dish: { isActive: true } },
          include: { dish: true },
        },
      },
    }),
    prisma.menu.findFirst({
      where: {
        cityId: input.cityId,
        deliverySlotId: input.slotId,
        date: { gte: deliveryDate, lt: new Date(deliveryDate.getTime() + 24 * 60 * 60 * 1000) },
      },
      include: {
        items: {
          where: { isAvailable: true, dish: { isActive: true } },
          include: { dish: true },
        },
      },
    }),
    prisma.boxPricing.findUnique({
      where: {
        cityId_deliverySlotId: {
          cityId: input.cityId,
          deliverySlotId: input.slotId,
        },
      },
    }),
    prisma.productionRun.findUnique({
      where: {
        cityId_date_deliverySlotId: {
          cityId: input.cityId,
          date: deliveryDate,
          deliverySlotId: input.slotId,
        },
      },
    }),
  ]);

  if (!city || !slot) {
    throw new Error('City or slot not found');
  }

  if (productionRun && (productionRun.status === 'FROZEN' || productionRun.status === 'DONE')) {
    const err = new Error('Приём заказов на этот слот закрыт');
    (err as Error & { code: string }).code = 'SLOT_FROZEN';
    throw err;
  }

  const menuDishMap = new Map<
    string,
    { id: string; name: string; category: DishCategory; price: number; costPrice: number | null; lineType: LineType }
  >();

  if (menuDay) {
    for (const mi of menuDay.items) {
      if (mi.isStopped) continue;
      menuDishMap.set(mi.dishId, {
        id: mi.dish.id,
        name: mi.dish.name,
        category: mi.dish.category,
        price: mi.price,
        costPrice: mi.dish.costPrice,
        lineType: mi.dish.lineType,
      });
    }
  } else if (menu) {
    for (const item of menu.items) {
      const d = item.dish;
      menuDishMap.set(item.dishId, {
        id: d.id,
        name: d.name,
        category: d.category,
        price: d.price,
        costPrice: d.costPrice,
        lineType: d.lineType,
      });
    }
  }

  if (menuDishMap.size === 0) {
    throw new Error('Menu not available for the selected date and slot');
  }

  if (slot.maxOrdersPerDay != null) {
    const { start: dayStart, end: dayEnd } = dateKeyToUtcDayRange(input.deliveryDate);
    const count = await prisma.order.count({
      where: {
        deliverySlotId: input.slotId,
        deliveryDate: { gte: dayStart, lt: dayEnd },
        status: { in: CAPACITY_ORDER_STATUSES },
      },
    });
    const { remaining } = getEffectiveCapacity(slot.maxOrdersPerDay, count, input.deliveryDate);
    if (remaining <= 0) {
      const err = new Error('Лимит на этот день/слот исчерпан');
      (err as Error & { code: string }).code = 'SLOT_FULL';
      throw err;
    }
  }

  const pricedItems: PricedItem[] = [];

  for (const it of input.items) {
    const dish = menuDishMap.get(it.dishId);
    if (!dish) {
      throw new Error('Dish is not available in menu');
    }

    // For MVP: core categories must have qty = 1
    const coreCategories: DishCategory[] = [DishCategory.SOUP, DishCategory.MAIN, DishCategory.SALAD];
    if (coreCategories.includes(dish.category) && it.qty !== 1) {
      throw new Error('Core dishes must have quantity 1 for box pricing');
    }

    pricedItems.push({
      dishId: dish.id,
      quantity: it.qty,
      category: dish.category,
      lineType: dish.lineType,
      name: dish.name,
      price: dish.price,
      costPrice: dish.costPrice ?? 0,
    });
  }

  const applyBox = input.applyBoxPricing ?? false;
  const pricing = calculateOrderPricing(pricedItems, boxPricing, applyBox);

  if (!pricing.minOrderMet) {
    const error = new Error('Minimum order amount not met');
    // @ts-expect-error custom code
    error.code = 'MIN_ORDER_NOT_MET';
    throw error;
  }

  let company: { id: string; cityId: string; billingModel: BillingModel; companyPaysBaseAmount: number | null } | null = null;
  if (input.companyId || input.companySlug) {
    const c = await prisma.company.findFirst({
      where: input.companyId
        ? { id: input.companyId, isActive: true }
        : { slug: (input.companySlug ?? '').toLowerCase().trim(), isActive: true },
    });
    if (c && c.cityId === city.id) company = c;
    else if (input.companyId || input.companySlug) {
      const err = new Error('Company not found or not available for this city');
      (err as any).code = 'COMPANY_NOT_FOUND';
      throw err;
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    // Find or create user by phone
    let user = await tx.user.findUnique({
      where: { phone },
    });

    if (!user) {
      user = await tx.user.create({
        data: {
          phone,
        },
      });

      await tx.customerProfile.create({
        data: {
          userId: user.id,
          name: input.customerName,
          source: options?.source ?? CustomerSource.PWA,
        },
      });
    }

    if (company) {
      const member = await tx.companyMember.findUnique({
        where: { companyId_userId: { companyId: company.id, userId: user.id } },
      });
      if (!member?.isActive) {
        const err = new Error('You are not a member of this company');
        (err as any).code = 'NOT_COMPANY_MEMBER';
        throw err;
      }
    }

    // Capacity control: slot full (business protection)
    const maxOrders = slot.maxOrdersPerSlot ?? 0;
    if (maxOrders > 0) {
      const ordersInSlot = await tx.order.count({
        where: {
          cityId: city.id,
          deliverySlotId: slot.id,
          deliveryDate,
          status: { in: CAPACITY_ORDER_STATUSES },
        },
      });
      if (ordersInSlot >= maxOrders) {
        const err = new Error('This delivery slot is full');
        (err as any).code = 'SLOT_FULL';
        throw err;
      }
    }

    let companyCoveredAmount = 0;
    let employeePayAmount = pricing.totalPrice;
    let companyBillingModelSnapshot: BillingModel | null = null;
    if (company) {
      companyBillingModelSnapshot = company.billingModel;
      if (company.billingModel === 'SELF_PAY') {
        companyCoveredAmount = 0;
        employeePayAmount = pricing.totalPrice;
      } else if (company.billingModel === 'COMPANY_PAY') {
        companyCoveredAmount = pricing.totalPrice;
        employeePayAmount = 0;
      } else {
        const base =
          company.companyPaysBaseAmount ??
          (pricing.boxPricingApplied && pricing.boxPrice != null ? pricing.boxPrice : 300);
        companyCoveredAmount = Math.min(pricing.totalPrice, base);
        employeePayAmount = pricing.totalPrice - companyCoveredAmount;
      }
    }

    const order = await tx.order.create({
      data: {
        cityId: city.id,
        deliverySlotId: slot.id,
        userId: user.id,
        companyId: company?.id ?? null,
        customerName: input.customerName,
        phone,
        address: input.address,
        comment: input.comment,
        status: OrderStatus.NEW,
        deliveryDate,
        isSubscription: false,
        source: options?.source === CustomerSource.VK ? OrderSource.VK : OrderSource.PWA,
        applyBoxPricing: pricing.boxPricingApplied,
        boxPriceApplied: pricing.boxPrice,
        companyBillingModelSnapshot,
        companyCoveredAmount,
        employeePayAmount,
        companyBonusEligible: false,
        totalPrice: pricing.totalPrice,
        foodCost: pricing.foodCost,
        grossMargin: pricing.grossMargin,
      },
    });

    for (const item of pricedItems) {
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          dishId: item.dishId,
          quantity: item.quantity,
          nameSnapshot: item.name,
          priceSnapshot: item.price,
          costSnapshot: item.costPrice,
          categorySnapshot: item.category,
        },
      });
    }

    // Update customer profile stats
    await tx.customerProfile.update({
      where: { userId: user.id },
      data: {
        lastOrderDate: new Date(),
        ordersCount: {
          increment: 1,
        },
        totalSpent: {
          increment: pricing.totalPrice,
        },
      },
    });

    const profile = await tx.customerProfile.findUnique({
      where: { userId: user.id },
    });

    if (profile) {
      const avgOrderValue =
        profile.ordersCount > 0 ? Math.round(profile.totalSpent / profile.ordersCount) : 0;

      await tx.customerProfile.update({
        where: { userId: user.id },
        data: {
          avgOrderValue,
        },
      });
    }

    return order;
  });

  await emitEvent({
    type: EventType.ORDER_CREATED,
    payload: {
      orderId: result.id,
      cityId: result.cityId,
      deliverySlotId: result.deliverySlotId,
      totalPrice: result.totalPrice,
      ...(result.companyId && { companyId: result.companyId }),
    },
    userId: result.userId ?? undefined,
    orderId: result.id,
  });

  let currentStreak = 0;
  if (result.userId) {
    await updateCustomerStreak(result.userId, deliveryDate);
    const streak = await prisma.customerStreak.findUnique({
      where: { userId: result.userId },
      select: { currentStreak: true },
    });
    currentStreak = streak?.currentStreak ?? 0;
  }

  return { orderId: result.id, currentStreak };
};

/** Update customer streak by delivery date (one count per day). */
export async function updateCustomerStreak(userId: string, deliveryDate: Date): Promise<void> {
  const dayStart = new Date(deliveryDate);
  dayStart.setUTCHours(0, 0, 0, 0);

  const existing = await prisma.customerStreak.findUnique({
    where: { userId },
  });

  if (!existing) {
    await prisma.customerStreak.create({
      data: { userId, currentStreak: 1, lastOrderDate: dayStart },
    });
    return;
  }

  const last = new Date(existing.lastOrderDate);
  last.setUTCHours(0, 0, 0, 0);
  const lastTs = last.getTime();
  const deliveryTs = dayStart.getTime();

  if (lastTs === deliveryTs) return; // same day, already counted

  if (deliveryTs - lastTs === ONE_DAY_MS) {
    await prisma.customerStreak.update({
      where: { userId },
      data: { currentStreak: existing.currentStreak + 1, lastOrderDate: dayStart },
    });
  } else {
    await prisma.customerStreak.update({
      where: { userId },
      data: { currentStreak: 1, lastOrderDate: dayStart },
    });
  }
}

export const createSubscriptionLead = async (input: SubscriptionLeadInput) => {
  if (input.consent !== true) {
    const err = new Error('Consent required');
    (err as Error & { code: string }).code = 'VALIDATION_ERROR';
    throw err;
  }
  const phone = normalizePhone(input.phone);
  await prisma.subscriptionLead.create({
    data: {
      name: input.name.trim(),
      phone,
      consent: true,
    },
  });
  return { ok: true };
};
