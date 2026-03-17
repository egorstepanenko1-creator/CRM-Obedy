import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

export const integrationAuth = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.header('X-Integration-Token');

  if (!token || token !== env.INTEGRATION_TOKEN) {
    res.status(401).json({
      ok: false,
      error: {
        code: 'INTEGRATION_UNAUTHORIZED',
        message: 'Invalid integration token',
      },
    });
    return;
  }

  next();
};

