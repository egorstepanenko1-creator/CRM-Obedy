import { DishCategory } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateKeyToUtcMidnight } from '../../utils/date';
import type { CreateMenuDayItemBody, MenuDayQuery, UpdateMenuDayItemBody } from './menuDay.dto';

export async function getOrCreateMenuDay(query: MenuDayQuery) {
  const date = dateKeyToUtcMidnight(query.date);
  let menuDay = await prisma.menuDay.findUnique({
    where: { cityId_date: { cityId: query.cityId, date } },
    include: {
      items: {
        include: { dish: true },
        orderBy: [{ position: 'asc' }, { dish: { name: 'asc' } }],
      },
    },
  });

  if (!menuDay) {
    const city = await prisma.city.findUnique({ where: { id: query.cityId } });
    if (!city) return null;
    const dishes = await prisma.dish.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    let pos = 0;
    const created = await prisma.menuDay.create({
      data: {
        cityId: query.cityId,
        date,
        items: {
          create: dishes.map((d) => ({
            dishId: d.id,
            price: d.price,
            position: pos++,
            isAvailable: true,
          })),
        },
      },
    });
    menuDay = await prisma.menuDay.findUniqueOrThrow({
      where: { id: created.id },
      include: {
        items: {
          include: { dish: true },
          orderBy: [{ position: 'asc' }, { dish: { name: 'asc' } }],
        },
      },
    });
  }

  const byCategory: Record<DishCategory, typeof menuDay.items> = {
    SOUP: [],
    MAIN: [],
    SALAD: [],
    EXTRA: [],
  };
  for (const item of menuDay.items) {
    byCategory[item.dish.category].push(item);
  }
  return {
    id: menuDay.id,
    cityId: menuDay.cityId,
    date: query.date,
    items: menuDay.items.map((i) => ({
      id: i.id,
      menuDayId: i.menuDayId,
      dishId: i.dishId,
      dishName: i.dish.name,
      category: i.dish.category,
      price: i.price,
      position: i.position,
      isAvailable: i.isAvailable,
      maxQty: i.maxQty,
    })),
    byCategory: {
      SOUP: byCategory.SOUP.map((i) => ({ id: i.id, dishId: i.dishId, dishName: i.dish.name, photoUrl: i.dish.photoUrl ?? undefined, price: i.price, position: i.position, isAvailable: i.isAvailable, isStopped: i.isStopped, maxQty: i.maxQty })),
      MAIN: byCategory.MAIN.map((i) => ({ id: i.id, dishId: i.dishId, dishName: i.dish.name, photoUrl: i.dish.photoUrl ?? undefined, price: i.price, position: i.position, isAvailable: i.isAvailable, isStopped: i.isStopped, maxQty: i.maxQty })),
      SALAD: byCategory.SALAD.map((i) => ({ id: i.id, dishId: i.dishId, dishName: i.dish.name, photoUrl: i.dish.photoUrl ?? undefined, price: i.price, position: i.position, isAvailable: i.isAvailable, isStopped: i.isStopped, maxQty: i.maxQty })),
      EXTRA: byCategory.EXTRA.map((i) => ({ id: i.id, dishId: i.dishId, dishName: i.dish.name, photoUrl: i.dish.photoUrl ?? undefined, price: i.price, position: i.position, isAvailable: i.isAvailable, isStopped: i.isStopped, maxQty: i.maxQty })),
    },
  };
}

export async function updateMenuDayItem(
  menuDayItemId: string,
  body: UpdateMenuDayItemBody
) {
  const data: { dishId?: string; isAvailable?: boolean; isStopped?: boolean; price?: number; position?: number; maxQty?: number | null } = {};

  if (body.dishId) {
    // Ensure new dish exists and has same category as current item
    const existing = await prisma.menuDayItem.findUnique({
      where: { id: menuDayItemId },
      include: { dish: true },
    });
    if (!existing) {
      throw new Error('MenuDayItem not found');
    }
    const newDish = await prisma.dish.findUnique({
      where: { id: body.dishId, isActive: true },
    });
    if (!newDish) {
      throw new Error('Dish not found or inactive');
    }
    if (newDish.category !== existing.dish.category) {
      throw new Error('Dish category mismatch');
    }
    data.dishId = body.dishId;
    // If price not explicitly provided, default to new dish price
    if (body.price === undefined) {
      data.price = newDish.price;
    }
  }

  if (body.isAvailable !== undefined) data.isAvailable = body.isAvailable;
  if (body.isStopped !== undefined) data.isStopped = body.isStopped;
  if (body.price !== undefined) data.price = body.price;
  if (body.position !== undefined) data.position = body.position;
  if (body.maxQty !== undefined) data.maxQty = body.maxQty;
  return prisma.menuDayItem.update({
    where: { id: menuDayItemId },
    data,
    include: { dish: true },
  });
}

export async function createMenuDayItem(body: CreateMenuDayItemBody) {
  const dish = await prisma.dish.findUnique({
    where: { id: body.dishId, isActive: true },
  });
  if (!dish) {
    throw new Error('Dish not found or inactive');
  }
  const position =
    body.position ??
    (await prisma.menuDayItem.count({
      where: { menuDayId: body.menuDayId },
    }));

  const created = await prisma.menuDayItem.create({
    data: {
      menuDayId: body.menuDayId,
      dishId: body.dishId,
      price: body.price,
      position,
      isAvailable: body.isAvailable ?? true,
      isStopped: body.isStopped ?? false,
    },
    include: { dish: true },
  });

  return created;
}

export async function deleteMenuDayItem(menuDayItemId: string) {
  await prisma.menuDayItem.delete({ where: { id: menuDayItemId } });
}
