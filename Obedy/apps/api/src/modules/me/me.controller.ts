import { Request, Response } from 'express';
import {
  MeOrdersQuerySchema,
  RepeatOrderBodySchema,
  ProfileUpdateSchema,
  OnboardingQuizSchema,
  EitherOrPreferenceSchema,
  OrderRatingSchema,
} from './me.dto';
import {
  getMe,
  getMeOrders,
  repeatOrder,
  updateProfile,
  submitOnboardingQuiz,
  submitDishPreference,
  getOrderRating,
  submitOrderRating,
} from './me.service';

export const getMeHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const data = await getMe(authUser.id);
  res.json({
    ok: true,
    ...data,
  });
};

export const getMeOrdersHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const parsed = MeOrdersQuerySchema.parse(req.query);
  const orders = await getMeOrders(authUser.id, parsed.limit);
  res.json({
    ok: true,
    orders,
    nextCursor: null,
  });
};

export const repeatOrderHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const { orderId } = req.params;
  const body = RepeatOrderBodySchema.parse(req.body);

  try {
    const result = await repeatOrder({
      userId: authUser.id,
      orderId,
      cityId: body.cityId,
      slotId: body.slotId,
      deliveryDate: body.deliveryDate,
      applyBoxPricing: body.applyBoxPricing,
    });

    res.json({
      ok: true,
      ...result,
    });
  } catch (err: any) {
    if (err?.code === 'ORDER_NOT_FOUND') {
      res.status(404).json({
        ok: false,
        error: {
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
        },
      });
      return;
    }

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

    if (err?.code === 'MENU_NOT_FOUND') {
      res.status(400).json({
        ok: false,
        error: {
          code: 'MENU_NOT_FOUND',
          message: 'Menu not found for selected date and slot',
        },
      });
      return;
    }

    throw err;
  }
};

export const updateProfileHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const body = ProfileUpdateSchema.parse(req.body);
  await updateProfile(authUser.id, body);
  res.json({ ok: true });
};

export const onboardingQuizHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const body = OnboardingQuizSchema.parse(req.body);
  await submitOnboardingQuiz(authUser.id, body);
  res.json({ ok: true });
};

export const eitherOrPreferenceHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const body = EitherOrPreferenceSchema.parse(req.body);
  await submitDishPreference({
    userId: authUser.id,
    cityId: body.cityId,
    leftDishId: body.leftDishId,
    rightDishId: body.rightDishId,
    chosenDishId: body.chosenDishId,
    context: body.context,
  });
  res.json({ ok: true });
};

export const getOrderRatingHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const { orderId } = req.params;
  const result = await getOrderRating(authUser.id, orderId);
  if (result === null) {
    res.status(404).json({ ok: false, error: { code: 'ORDER_NOT_FOUND', message: 'Order not found' } });
    return;
  }
  res.json({ ok: true, rating: result ?? null });
};

export const submitOrderRatingHandler = async (req: Request, res: Response): Promise<void> => {
  const authUser = req.user!;
  const { orderId } = req.params;
  const body = OrderRatingSchema.parse(req.body);
  try {
    await submitOrderRating(authUser.id, orderId, body);
    res.json({ ok: true });
  } catch (err: any) {
    if (err?.code === 'ORDER_NOT_FOUND') {
      res.status(404).json({ ok: false, error: { code: 'ORDER_NOT_FOUND', message: 'Order not found' } });
      return;
    }
    if (err?.code === 'ORDER_NOT_DELIVERED' || err?.code === 'RATING_EXPIRED') {
      res.status(400).json({ ok: false, error: { code: err.code, message: err.message } });
      return;
    }
    if (err?.code === 'ALREADY_RATED') {
      res.status(409).json({ ok: false, error: { code: 'ALREADY_RATED', message: 'Already rated' } });
      return;
    }
    throw err;
  }
};

