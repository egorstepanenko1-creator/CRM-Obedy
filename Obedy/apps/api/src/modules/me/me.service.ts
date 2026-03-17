import { CustomerSource, DishCategory, LineType, OrderSource, Prisma } from '@prisma/client';
import { prisma } from '../../prisma/client';

const RATING_DAYS = 7;
import { dateKeyToUtcMidnight, dateToDateKey } from '../../utils/date';
import type { PricingPreview } from '../public/public.service';
import { calculateOrderPricing } from '../public/public.service';

export const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      companyMembers: {
        where: { isActive: true },
        include: { company: { include: { city: true } } },
      },
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  const profile = user.profile;
  const activeMember = user.companyMembers[0];
  const company = activeMember
    ? {
        id: activeMember.company.id,
        slug: activeMember.company.slug,
        name: activeMember.company.name,
        cityId: activeMember.company.cityId,
        cityName: activeMember.company.city.name,
        billingModel: activeMember.company.billingModel,
        minOrdersForBonus: activeMember.company.minOrdersForBonus,
        bonusPercent: activeMember.company.bonusPercent,
        companyPaysBaseAmount: activeMember.company.companyPaysBaseAmount,
        myRole: activeMember.role,
      }
    : null;

  const profileComplete =
    !!profile?.name && !!profile?.defaultAddress && profile.defaultAddress.trim().length > 0;

  return {
    user: {
      id: user.id,
      role: user.role,
      phone: user.phone,
    },
    profile: profile && {
      name: profile.name,
      defaultAddress: profile.defaultAddress ?? undefined,
      source: profile.source,
      tags: profile.tags,
      comment: profile.comment,
      lastOrderDate: profile.lastOrderDate,
      ordersCount: profile.ordersCount,
      totalSpent: profile.totalSpent,
      avgOrderValue: profile.avgOrderValue,
    },
    profileComplete: !!profile && profileComplete,
    company,
  };
};

export const getMeOrders = async (userId: string, limit: number) => {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      city: true,
      deliverySlot: true,
      company: true,
      rating: true,
      items: {
        include: {
          dish: true,
        },
      },
    },
  });

  const ratingCutoff = new Date();
  ratingCutoff.setDate(ratingCutoff.getDate() - RATING_DAYS);

  return orders.map((o) => ({
    id: o.id,
    createdAt: o.createdAt,
    deliveryDate: dateToDateKey(o.deliveryDate),
    city: {
      id: o.city.id,
      name: o.city.name,
    },
    slot: {
      id: o.deliverySlot.id,
      name: o.deliverySlot.name,
      startTime: o.deliverySlot.startTime,
      endTime: o.deliverySlot.endTime,
    },
    status: o.status,
    source: o.source,
    isSubscription: o.isSubscription,
    totalPrice: o.totalPrice,
    foodCost: o.foodCost,
    grossMargin: o.grossMargin,
    applyBoxPricing: o.applyBoxPricing,
    boxPriceApplied: o.boxPriceApplied,
    company: o.company
      ? {
          id: o.company.id,
          slug: o.company.slug,
          name: o.company.name,
          billingModel: o.companyBillingModelSnapshot ?? o.company.billingModel,
          companyCoveredAmount: o.companyCoveredAmount,
          employeePayAmount: o.employeePayAmount,
          companyBonusEligible: o.companyBonusEligible,
        }
      : undefined,
    items: o.items.map((i) => ({
      dishId: i.dishId,
      category: i.categorySnapshot ?? i.dish.category,
      quantity: i.quantity,
      name: i.nameSnapshot,
      price: i.priceSnapshot,
    })),
    rating: o.rating
      ? {
          kitchenStars: o.rating.kitchenStars,
          deliveryStars: o.rating.deliveryStars,
          menuStars: o.rating.menuStars,
          comment: o.rating.comment ?? undefined,
        }
      : undefined,
    canRate:
      o.status === 'DELIVERED' && !o.rating && o.updatedAt >= ratingCutoff,
  }));
};

type RepeatDraftItem = {
  dishId: string;
  qty: number;
};

type RepeatDiff = {
  removed: {
    dishId: string;
    name: string;
    category: DishCategory;
    reason: 'NOT_IN_MENU';
  }[];
  suggestions: Record<
    DishCategory,
    { dishId: string; name: string; price: number; lineType: LineType }[]
  >;
};

type RepeatResult = {
  result: 'DRAFT' | 'PARTIAL';
  draft: {
    cityId: string;
    slotId: string;
    deliveryDate: string;
    applyBoxPricing: boolean;
    items: RepeatDraftItem[];
  };
  diff?: RepeatDiff;
  pricingPreview: {
    totalPrice: number;
    minOrderMet: boolean;
    boxPricingApplied: boolean;
    boxPrice: number | null;
  };
  warnings: { code: string; message: string }[];
};

export const repeatOrder = async (params: {
  userId: string;
  orderId: string;
  cityId: string;
  slotId: string;
  deliveryDate: string;
  applyBoxPricing?: boolean;
}): Promise<RepeatResult> => {
  const { userId, orderId, cityId, slotId, deliveryDate, applyBoxPricing } = params;

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId,
    },
    include: {
      items: true,
    },
  });

  if (!order) {
    const err: any = new Error('Order not found');
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }

  const todayKey = dateToDateKey(new Date());
  if (deliveryDate < todayKey) {
    const err: any = new Error('Delivery date cannot be in the past');
    err.code = 'INVALID_DELIVERY_DATE';
    throw err;
  }

  const targetDate = dateKeyToUtcMidnight(deliveryDate);

  const menu = await prisma.menu.findUnique({
    where: {
      cityId_deliverySlotId_date: {
        cityId,
        deliverySlotId: slotId,
        date: targetDate,
      },
    },
    include: {
      items: {
        where: {
          isAvailable: true,
          dish: {
            isActive: true,
          },
        },
        include: {
          dish: true,
        },
      },
    },
  });

  if (!menu) {
    const err: any = new Error('Menu not found for selected date and slot');
    err.code = 'MENU_NOT_FOUND';
    throw err;
  }

  const menuDishMap = new Map<string, (typeof menu.items)[number]['dish']>();
  for (const item of menu.items) {
    menuDishMap.set(item.dishId, item.dish);
  }

  const removed: RepeatDiff['removed'] = [];
  const pricedItems: {
    dishId: string;
    quantity: number;
    category: DishCategory;
    lineType: LineType;
    name: string;
    price: number;
    costPrice: number;
  }[] = [];

  for (const item of order.items) {
    const dish = menuDishMap.get(item.dishId);
    if (!dish) {
      removed.push({
        dishId: item.dishId,
        name: item.nameSnapshot,
        category: DishCategory.MAIN, // will correct below
        reason: 'NOT_IN_MENU',
      });
      continue;
    }

    pricedItems.push({
      dishId: dish.id,
      quantity: item.quantity,
      category: dish.category,
      lineType: dish.lineType,
      name: dish.name,
      price: dish.price,
      costPrice: dish.costPrice ?? 0,
    });
  }

  // Fix categories for removed items using current menu if possible
  for (const r of removed) {
    const dish = menuDishMap.get(r.dishId);
    if (dish) {
      r.category = dish.category;
    }
  }

  const applyBoxRequested = applyBoxPricing ?? true;
  const pricing: PricingPreview = calculateOrderPricing(
    pricedItems,
    await prisma.boxPricing.findUnique({
      where: {
        cityId_deliverySlotId: {
          cityId,
          deliverySlotId: slotId,
        },
      },
    }),
    applyBoxRequested,
  );

  const hasSoup = pricedItems.some((i) => i.category === DishCategory.SOUP);
  const hasMain = pricedItems.some((i) => i.category === DishCategory.MAIN);
  const hasSalad = pricedItems.some((i) => i.category === DishCategory.SALAD);

  const warnings: { code: string; message: string }[] = [];
  if (!pricing.minOrderMet) {
    warnings.push({
      code: 'MIN_ORDER_NOT_MET',
      message: 'Минимальная сумма заказа — 300 ₽',
    });
  }
  if (!(hasSoup && hasMain && hasSalad)) {
    warnings.push({
      code: 'BOX_PRICING_NOT_APPLIED',
      message: 'Для цены бокса нужен суп + горячее + салат',
    });
  }

  const draftItems: RepeatDraftItem[] = pricedItems.map((p) => ({
    dishId: p.dishId,
    qty: p.quantity,
  }));

  const suggestions: RepeatDiff['suggestions'] = {
    SOUP: [],
    MAIN: [],
    SALAD: [],
    EXTRA: [],
  };

  const removedCategories = new Set<DishCategory>(removed.map((r: RepeatDiff['removed'][number]) => r.category));
  for (const cat of [DishCategory.SOUP, DishCategory.MAIN, DishCategory.SALAD]) {
    if (!removedCategories.has(cat)) continue;
    const candidates = menu.items
      .filter((mi) => mi.dish.category === cat)
      .slice(0, 5)
      .map((mi) => ({
        dishId: mi.dish.id,
        name: mi.dish.name,
        price: mi.dish.price,
        lineType: mi.dish.lineType,
      }));
    (suggestions as any)[cat] = candidates;
  }

  const resultType: RepeatResult['result'] = removed.length > 0 ? 'PARTIAL' : 'DRAFT';

  return {
    result: resultType,
    draft: {
      cityId,
      slotId,
      deliveryDate,
      applyBoxPricing: pricing.boxPricingApplied,
      items: draftItems,
    },
    diff:
      removed.length > 0
        ? {
            removed,
            suggestions,
          }
        : undefined,
    pricingPreview: {
      totalPrice: pricing.totalPrice,
      minOrderMet: pricing.minOrderMet,
      boxPricingApplied: pricing.boxPricingApplied,
      boxPrice: pricing.boxPrice,
    },
    warnings,
  };
};

export const updateProfile = async (
  userId: string,
  data: { name?: string; defaultAddress?: string }
) => {
  const update: { name?: string | null; defaultAddress?: string | null } = {};
  if (data.name !== undefined) update.name = data.name.trim() || null;
  if (data.defaultAddress !== undefined) update.defaultAddress = data.defaultAddress?.trim() || null;

  await prisma.customerProfile.upsert({
    where: { userId },
    update,
    create: {
      userId,
      name: update.name != null ? update.name : undefined,
      defaultAddress: update.defaultAddress != null ? update.defaultAddress : undefined,
      source: CustomerSource.PWA,
    },
  });
  return { ok: true };
};

export const submitOnboardingQuiz = async (
  userId: string,
  data: { allergies?: string[]; goal?: string; preferences?: Record<string, unknown> }
) => {
  await prisma.onboardingQuiz.upsert({
    where: { userId },
    update: {
      allergies: data.allergies ?? [],
      goal: data.goal ?? null,
      preferences: (data.preferences ?? undefined) as Prisma.InputJsonValue | undefined,
    },
    create: {
      userId,
      allergies: data.allergies ?? [],
      goal: data.goal ?? null,
      preferences: (data.preferences ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
  return { ok: true };
};

export const submitDishPreference = async (params: {
  userId: string | null;
  cityId: string;
  leftDishId: string;
  rightDishId: string;
  chosenDishId: string;
  context?: { slot?: string; date?: string; lineType?: string };
}) => {
  await prisma.dishPreferenceEvent.create({
    data: {
      userId: params.userId ?? undefined,
      cityId: params.cityId,
      leftDishId: params.leftDishId,
      rightDishId: params.rightDishId,
      chosenDishId: params.chosenDishId,
      context: params.context ?? undefined,
    },
  });
  return { ok: true };
};

export const getOrderRating = async (userId: string, orderId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { rating: true },
  });
  if (!order) return null;
  if (order.status !== 'DELIVERED') return null;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RATING_DAYS);
  if (order.updatedAt < cutoff) return null;
  return order.rating
    ? {
        kitchenStars: order.rating.kitchenStars,
        deliveryStars: order.rating.deliveryStars,
        menuStars: order.rating.menuStars,
        comment: order.rating.comment ?? undefined,
      }
    : undefined; // not rated yet
};

export const submitOrderRating = async (
  userId: string,
  orderId: string,
  data: { kitchenStars: number; deliveryStars: number; menuStars: number; comment?: string }
) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { rating: true },
  });
  if (!order) {
    const err: any = new Error('Order not found');
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }
  if (order.status !== 'DELIVERED') {
    const err: any = new Error('Can only rate delivered orders');
    err.code = 'ORDER_NOT_DELIVERED';
    throw err;
  }
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - RATING_DAYS);
  if (order.updatedAt < cutoff) {
    const err: any = new Error('Rating window expired');
    err.code = 'RATING_EXPIRED';
    throw err;
  }
  if (order.rating) {
    const err: any = new Error('Already rated');
    err.code = 'ALREADY_RATED';
    throw err;
  }
  await prisma.orderRating.create({
    data: {
      orderId,
      kitchenStars: data.kitchenStars,
      deliveryStars: data.deliveryStars,
      menuStars: data.menuStars,
      comment: data.comment ?? null,
    },
  });
  return { ok: true };
};


