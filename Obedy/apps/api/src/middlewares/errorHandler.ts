import { NextFunction, Request, Response } from 'express';
import { logError } from '../config/logger';

// Centralized error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction): void => {
  const requestId = req.requestId;
  // @ts-expect-error custom property
  const startTime: number | undefined = req.startTime;
  const durationMs = typeof startTime === 'number' ? Date.now() - startTime : undefined;

  const statusCode = res.statusCode && res.statusCode >= 400 ? res.statusCode : 500;

  const errorObj = err as { code?: string; statusCode?: number };
  const errorCode = errorObj?.code ?? 'INTERNAL_SERVER_ERROR';

  logError('request_error', {
    requestId,
    method: req.method,
    path: req.originalUrl || req.url,
    statusCode,
    durationMs,
    userId: (req as Request & { user?: { id: string; role: string } }).user?.id,
    userRole: (req as Request & { user?: { id: string; role: string } }).user?.role,
    errorCode,
  });

  res.status(500).json({
    ok: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected error occurred',
      requestId,
    },
  });
};

