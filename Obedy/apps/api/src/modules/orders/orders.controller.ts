import { Request, Response } from 'express';
import {
  AdminEventsQuerySchema,
  AdminKitchenLoadQuerySchema,
  AdminKitchenQuerySchema,
  AdminOrdersQuerySchema,
  AdminUpdateStatusSchema,
  KitchenDailyPlanQuerySchema,
  KitchenPreparedBodySchema,
} from './orders.dto';
import { AdminUpdateSlotSchema } from './orders.dto';
import {
  getAdminEvents,
  getAdminOrders,
  getAdminSlots,
  getKitchenAggregation,
  getKitchenDailyPlan,
  getKitchenLoad,
  updateKitchenPrepared,
  updateOrderStatus,
  updateSlot,
} from './orders.service';

export const getAdminOrdersHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = AdminOrdersQuerySchema.parse(req.query);
  const orders = await getAdminOrders(parsed);
  res.json({ ok: true, orders });
};

export const getKitchenHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = AdminKitchenQuerySchema.parse(req.query);
  const items = await getKitchenAggregation(parsed);
  res.json({ ok: true, items });
};

export const patchKitchenPreparedHandler = async (req: Request, res: Response): Promise<void> => {
  const body = KitchenPreparedBodySchema.parse(req.body);
  const result = await updateKitchenPrepared(body);
  res.json({ ok: true, ...result });
};

export const getKitchenDailyPlanHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = KitchenDailyPlanQuerySchema.parse(req.query);
  const plan = await getKitchenDailyPlan(parsed);
  res.json({ ok: true, plan });
};

export const getKitchenLoadHandler = async (req: Request, res: Response): Promise<void> => {
  const parsed = AdminKitchenLoadQuerySchema.parse(req.query);
  const slots = await getKitchenLoad(parsed);
  res.json({ ok: true, slots });
};

export const updateStatusHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const parsedBody = AdminUpdateStatusSchema.parse(req.body);

  if (!req.user) {
    res.status(401).json({
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
    });
    return;
  }

  const updated = await updateOrderStatus({
    orderId: id,
    newStatus: parsedBody.status,
    changedByUserId: req.user.id,
  });

  res.json({
    ok: true,
    order: {
      id: updated.id,
      status: updated.status,
    },
  });
};

export const getSlotsHandler = async (_req: Request, res: Response): Promise<void> => {
  const slots = await getAdminSlots();
  res.json({ ok: true, slots });
};

export const updateSlotHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const body = AdminUpdateSlotSchema.parse(req.body);
  const slot = await updateSlot(id, {
    maxOrdersPerDay: body.maxOrdersPerDay,
    priceModifier: body.priceModifier,
    incentiveType: body.incentiveType,
    incentiveLabel: body.incentiveLabel,
  });
  res.json({
    ok: true,
    slot: {
      id: slot.id,
      maxOrdersPerDay: slot.maxOrdersPerDay,
      priceModifier: slot.priceModifier,
      incentiveType: slot.incentiveType,
      incentiveLabel: slot.incentiveLabel ?? undefined,
    },
  });
};

export const getAdminEventsHandler = async (req: Request, res: Response): Promise<void> => {
  const query = AdminEventsQuerySchema.parse(req.query);
  const result = await getAdminEvents(query);
  res.json({ ok: true, events: result.events, nextCursor: result.nextCursor });
};
