import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { meRateLimiter } from '../../middlewares/rateLimit';
import {
  getMeHandler,
  getMeOrdersHandler,
  repeatOrderHandler,
  updateProfileHandler,
  onboardingQuizHandler,
  eitherOrPreferenceHandler,
  getOrderRatingHandler,
  submitOrderRatingHandler,
} from './me.controller';
import { joinHandler, getMyCompanyHandler } from '../companies/companies.controller';
import {
  JoinCompanySchema,
} from '../companies/companies.dto';
import {
  ProfileUpdateSchema,
  OnboardingQuizSchema,
  EitherOrPreferenceSchema,
  OrderRatingSchema,
} from './me.dto';

export const meRouter = Router();

meRouter.use(meRateLimiter, requireAuth);

meRouter.get('/', getMeHandler);
meRouter.get('/orders', getMeOrdersHandler);
meRouter.post('/orders/:orderId/repeat', repeatOrderHandler);
meRouter.get('/orders/:orderId/rating', getOrderRatingHandler);
meRouter.post('/orders/:orderId/rating', validate(OrderRatingSchema), submitOrderRatingHandler);
meRouter.patch('/profile', validate(ProfileUpdateSchema), updateProfileHandler);
meRouter.post('/onboarding/quiz', validate(OnboardingQuizSchema), onboardingQuizHandler);
meRouter.post('/preferences/either-or', validate(EitherOrPreferenceSchema), eitherOrPreferenceHandler);
meRouter.post('/company/join', validate(JoinCompanySchema), joinHandler);
meRouter.get('/company', getMyCompanyHandler);

