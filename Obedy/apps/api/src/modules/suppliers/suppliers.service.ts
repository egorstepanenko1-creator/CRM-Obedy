import { prisma } from '../../prisma/client';
import { dateKeyToUtcMidnight } from '../../utils/date';
import { OrderStatus } from '@prisma/client';
import type { ImportPriceBody } from './suppliers.dto';

export async function listSuppliers() {
  return prisma.supplier.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, contact: true },
  });
}

export async function createSupplier(name: string, contact?: string) {
  return prisma.supplier.create({
    data: { name, contact: contact ?? null },
  });
}

export async function importPrices(body: ImportPriceBody): Promise<{ imported: number }> {
  const date = dateKeyToUtcMidnight(body.date);
  const supplier = await prisma.supplier.findUnique({ where: { id: body.supplierId } });
  if (!supplier) throw new Error('Supplier not found');
  let imported = 0;
  for (const row of body.rows) {
    const ing = await prisma.ingredient.findFirst({
      where: { name: { equals: row.ingredientName, mode: 'insensitive' } },
    });
    if (!ing) continue;
    await prisma.supplierPrice.upsert({
      where: {
        supplierId_ingredientId_date: {
          supplierId: body.supplierId,
          ingredientId: ing.id,
          date,
        },
      },
      update: { price: Math.round(row.price * 100), unit: row.unit },
      create: {
        supplierId: body.supplierId,
        ingredientId: ing.id,
        price: Math.round(row.price * 100),
        unit: row.unit,
        date,
      },
    });
    imported++;
  }
  return { imported };
}

export async function getPurchaseRecommendation(dateKey: string, cityId?: string) {
  const date = dateKeyToUtcMidnight(dateKey);
  const nextDay = new Date(date.getTime() + 24 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({
    where: {
      deliveryDate: { gte: date, lt: nextDay },
      status: { in: [OrderStatus.NEW, OrderStatus.CONFIRMED] },
      ...(cityId && { cityId }),
    },
    include: {
      items: {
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
  const demandByIngredient = new Map<string, { name: string; quantity: number; unit: string }>();
  for (const order of orders) {
    for (const item of order.items) {
      const recipe = item.dish?.recipe;
      if (!recipe) continue;
      const qty = item.quantity;
      for (const ri of recipe.ingredients) {
        const key = ri.ingredient.id;
        const existing = demandByIngredient.get(key);
        const need = ri.quantityPerPortion * qty;
        if (existing) {
          existing.quantity += need;
        } else {
          demandByIngredient.set(key, {
            name: ri.ingredient.name,
            quantity: need,
            unit: ri.ingredient.unit,
          });
        }
      }
    }
  }
  const recommendation: {
    ingredientId: string;
    ingredientName: string;
    quantityNeeded: number;
    unit: string;
    recommendedSupplierId: string | null;
    recommendedSupplierName: string | null;
    pricePerUnit: number | null;
  }[] = [];
  for (const [ingredientId, demand] of demandByIngredient) {
    const prices = await prisma.supplierPrice.findMany({
      where: {
        ingredientId,
        date,
        supplier: { isActive: true },
      },
      orderBy: { price: 'asc' },
      take: 1,
      include: { supplier: true },
    });
    const best = prices[0];
    recommendation.push({
      ingredientId,
      ingredientName: demand.name,
      quantityNeeded: demand.quantity,
      unit: demand.unit,
      recommendedSupplierId: best?.supplierId ?? null,
      recommendedSupplierName: best?.supplier.name ?? null,
      pricePerUnit: best ? best.price / 100 : null,
    });
  }
  return { date: dateKey, recommendation };
}
