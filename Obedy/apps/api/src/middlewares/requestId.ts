import { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const incomingId = req.header('X-Request-Id');
  const requestId = incomingId && incomingId.trim().length > 0 ? incomingId : crypto.randomUUID();

  req.requestId = requestId;
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  // Capture start time for duration metrics (in ms)
  // @ts-expect-error custom property
  req.startTime = Date.now();

  next();
};

