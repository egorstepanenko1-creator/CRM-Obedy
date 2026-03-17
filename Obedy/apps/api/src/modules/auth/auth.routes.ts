import { Router } from 'express';
import {
  authRateLimiter,
  authRequestCodeRateLimiter,
  authVerifyCodeRateLimiter,
} from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import { RequestCodeSchema, VerifyCodeSchema } from './auth.dto';
import { requestCodeHandler, verifyCodeHandler, devBypassHandler } from './auth.controller';

export const authRouter = Router();

authRouter.post('/request-code', authRequestCodeRateLimiter, validate(RequestCodeSchema), requestCodeHandler);
authRouter.post('/verify-code', authVerifyCodeRateLimiter, validate(VerifyCodeSchema), verifyCodeHandler);
if (process.env.NODE_ENV === 'development') {
  authRouter.post('/dev-bypass', authRateLimiter, devBypassHandler);
}

