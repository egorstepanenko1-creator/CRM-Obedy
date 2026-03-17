import { Request, Response } from 'express';
import { getPublicMenu, createPublicOrder, getPublicCities, getPublicSlots, getPublicPromos, createSubscriptionLead } from './public.service';

export const getPromosHandler = async (_req: Request, res: Response): Promise<void> => {
  const promos = await getPublicPromos();
  res.json({ promos });
};

export const getMenuHandler = async (req: Request, res: Response): Promise<void> => {
  const { cityId, slotId, date } = req.query as { cityId: string; slotId: string; date: string };

  const menu = await getPublicMenu({ cityId, slotId, date });

  if (!menu) {
    res.status(404).json({
      ok: false,
      error: {
        code: 'MENU_NOT_FOUND',
        message: 'Menu not found for given city, slot and date',
      },
    });
    return;
  }

  res.json(menu);
};

export const getCitiesHandler = async (_req: Request, res: Response): Promise<void> => {
  const cities = await getPublicCities();
  res.json({ cities });
};

export const getSlotsHandler = async (req: Request, res: Response): Promise<void> => {
  const { cityId, date } = req.query as { cityId: string; date?: string };
  const slots = await getPublicSlots(cityId, date);
  res.json({ slots });
};

export const createOrderHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await createPublicOrder(req.body);
    res.status(201).json({ ok: true, orderId: order.orderId, currentStreak: order.currentStreak });
  } catch (err: any) {
    if (err?.code === 'INVALID_DELIVERY_DATE') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_DELIVERY_DATE',
          message: 'Delivery date cannot be in the past',
        },
      });
      return;
    }

    if (err?.code === 'MIN_ORDER_NOT_MET') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'MIN_ORDER_NOT_MET',
          message: 'Minimum order total is 300 RUB',
        },
      });
      return;
    }

    if (err instanceof Error && err.message === 'Menu not available for the selected date and slot') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'MENU_NOT_AVAILABLE',
          message: err.message,
        },
      });
      return;
    }

    if (err instanceof Error && err.message.startsWith('Dish is not available')) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'DISH_NOT_AVAILABLE',
          message: err.message,
        },
      });
      return;
    }

    if (err instanceof Error && err.message.startsWith('Box pricing')) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'BOX_PRICING_ERROR',
          message: err.message,
        },
      });
      return;
    }

    if (err instanceof Error && err.message.startsWith('Core dishes must')) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_BOX_COMPOSITION',
          message: err.message,
        },
      });
      return;
    }

    if (err?.code === 'COMPANY_NOT_FOUND') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'COMPANY_NOT_FOUND',
          message: err.message ?? 'Company not found or not available for this city',
        },
      });
      return;
    }

    if (err?.code === 'NOT_COMPANY_MEMBER') {
      res.status(403).json({
        ok: false,
        error: {
          code: 'NOT_COMPANY_MEMBER',
          message: err.message ?? 'You are not a member of this company',
        },
      });
      return;
    }

    if (err?.code === 'SLOT_FULL') {
      res.status(409).json({
        ok: false,
        error: {
          code: 'SLOT_FULL',
          message: err.message ?? 'This delivery slot is full',
        },
      });
      return;
    }

    if (err?.code === 'SLOT_FROZEN') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'SLOT_FROZEN',
          message: err.message ?? 'Приём заказов на этот слот закрыт',
        },
      });
      return;
    }

    throw err;
  }
};

export const subscriptionLeadHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    await createSubscriptionLead(req.body);
    res.status(201).json({ ok: true });
  } catch (err: any) {
    res.status(400).json({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err?.message ?? 'Invalid request',
      },
    });
  }
};
