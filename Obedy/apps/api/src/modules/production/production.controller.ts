import { Request, Response } from 'express';
import {
  getProductionRuns,
  freezeProductionSlot,
  unfreezeProductionSlot,
  doneProductionSlot,
} from './production.service';
import { ProductionQuerySchema, ProductionSlotBodySchema } from './production.dto';

export async function getProductionHandler(req: Request, res: Response): Promise<void> {
  const query = ProductionQuerySchema.parse(req.query);
  const slots = await getProductionRuns(query);
  res.json({ ok: true, slots });
}

export async function freezeSlotHandler(req: Request, res: Response): Promise<void> {
  const body = ProductionSlotBodySchema.parse(req.body);
  await freezeProductionSlot(body);
  res.json({ ok: true });
}

export async function unfreezeSlotHandler(req: Request, res: Response): Promise<void> {
  const body = ProductionSlotBodySchema.parse(req.body);
  await unfreezeProductionSlot(body);
  res.json({ ok: true });
}

export async function doneSlotHandler(req: Request, res: Response): Promise<void> {
  const body = ProductionSlotBodySchema.parse(req.body);
  await doneProductionSlot(body);
  res.json({ ok: true });
}
