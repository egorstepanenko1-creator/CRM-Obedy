import { Request, Response } from 'express';
import { requestLoginCode, verifyLoginCode, devBypassAdmin } from './auth.service';

export const requestCodeHandler = async (req: Request, res: Response): Promise<void> => {
  const { phone } = req.body;

  await requestLoginCode(
    { phone },
    {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    },
  );

  res.json({ ok: true });
};

export const verifyCodeHandler = async (req: Request, res: Response): Promise<void> => {
  const { phone, code } = req.body;

  const result = await verifyLoginCode(
    { phone, code },
    {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    },
  );

  res.json(result);
};

export const devBypassHandler = async (_req: Request, res: Response): Promise<void> => {
  const result = await devBypassAdmin();
  res.json(result);
};

