import { Request, Response } from 'express';
import { CreateMenuDayItemSchema, MenuDayQuerySchema, UpdateMenuDayItemSchema } from './menuDay.dto';
import { createMenuDayItem, deleteMenuDayItem, getOrCreateMenuDay, updateMenuDayItem } from './menuDay.service';

export async function getMenuDayHandler(req: Request, res: Response) {
  const query = req.query as { cityId: string; date: string };
  const result = await getOrCreateMenuDay(query);
  if (!result) {
    res.status(404).json({
      ok: false,
      error: { code: 'CITY_NOT_FOUND', message: 'City not found' },
    });
    return;
  }
  res.json({ ok: true, menuDay: result });
}

export async function updateMenuDayItemHandler(req: Request, res: Response) {
  const { id } = req.params;
  const body = UpdateMenuDayItemSchema.parse(req.body);
  const updated = await updateMenuDayItem(id, body);
  res.json({
    ok: true,
    item: {
      id: updated.id,
      dishId: updated.dishId,
      dishName: updated.dish.name,
      price: updated.price,
      position: updated.position,
      isAvailable: updated.isAvailable,
      isStopped: updated.isStopped,
      maxQty: updated.maxQty,
    },
  });
}

export async function createMenuDayItemHandler(req: Request, res: Response) {
  const body = CreateMenuDayItemSchema.parse(req.body);
  const item = await createMenuDayItem(body);
  res.status(201).json({
    ok: true,
    item: {
      id: item.id,
      menuDayId: item.menuDayId,
      dishId: item.dishId,
      dishName: item.dish.name,
      price: item.price,
      position: item.position,
      isAvailable: item.isAvailable,
      isStopped: item.isStopped,
      maxQty: item.maxQty,
    },
  });
}

export async function deleteMenuDayItemHandler(req: Request, res: Response) {
  const { id } = req.params;
  await deleteMenuDayItem(id);
  res.json({ ok: true });
}
