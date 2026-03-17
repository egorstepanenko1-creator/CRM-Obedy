import { Request, Response } from 'express';
import { exportOrders, exportMarketing, exportPurchases } from './exports.service';

export async function ordersHandler(req: Request, res: Response): Promise<void> {
  const date = req.query.date as string | undefined;
  const cityId = req.query.cityId as string | undefined;
  const data = await exportOrders(date, cityId);
  res.json({ ok: true, ...data });
}

export async function marketingHandler(req: Request, res: Response): Promise<void> {
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 500;
  const data = await exportMarketing(limit);
  res.json({ ok: true, ...data });
}

export async function purchasesHandler(req: Request, res: Response): Promise<void> {
  const date = req.query.date as string | undefined;
  const data = await exportPurchases(date);
  res.json({ ok: true, ...data });
}
