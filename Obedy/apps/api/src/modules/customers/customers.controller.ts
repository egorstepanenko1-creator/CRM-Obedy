import { Request, Response } from 'express';
import {
  AdminCustomersQuerySchema,
  AdminUpdateCustomerSchema,
  AdminAddTagSchema,
  AdminRemoveTagSchema,
  AdminEmitSleepingSchema,
} from './customers.dto';
import {
  getCustomers,
  getCustomerById,
  updateCustomer,
  addTag,
  removeTag,
  emitSleepingEvents,
  emitManualNudge,
} from './customers.service';

export async function getCustomersHandler(req: Request, res: Response): Promise<void> {
  const query = AdminCustomersQuerySchema.parse(req.query);
  const list = await getCustomers(query);
  res.json({ ok: true, customers: list });
}

export async function getCustomerHandler(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  const customer = await getCustomerById(userId);
  if (!customer) {
    res.status(404).json({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Customer not found' },
    });
    return;
  }
  res.json({ ok: true, customer });
}

export async function updateCustomerHandler(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  if (process.env.NODE_ENV !== 'production' && req.body && Object.keys(req.body).length > 0) {
    // Dev-only: verify PATCH payload is received (log keys only, no PII)
    console.debug('[PATCH customer] body keys:', Object.keys(req.body));
  }
  const body = AdminUpdateCustomerSchema.parse(req.body);
  try {
    const customer = await updateCustomer(userId, body);
    res.json({ ok: true, customer });
  } catch (err: any) {
    if (err?.code === 'NOT_FOUND') {
      res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Customer not found' },
      });
      return;
    }
    throw err;
  }
}

export async function addTagHandler(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  const { tag } = AdminAddTagSchema.parse(req.body);
  try {
    const customer = await addTag(userId, tag);
    res.json({ ok: true, customer });
  } catch (err: any) {
    if (err?.code === 'NOT_FOUND') {
      res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Customer not found' },
      });
      return;
    }
    throw err;
  }
}

export async function removeTagHandler(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  const { tag } = AdminRemoveTagSchema.parse(req.body);
  try {
    const customer = await removeTag(userId, tag);
    res.json({ ok: true, customer });
  } catch (err: any) {
    if (err?.code === 'NOT_FOUND') {
      res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Customer not found' },
      });
      return;
    }
    throw err;
  }
}

export async function emitSleepingHandler(req: Request, res: Response): Promise<void> {
  const body = AdminEmitSleepingSchema.parse(req.body);
  const result = await emitSleepingEvents(body.sleepingDays);
  res.json({ ok: true, emitted: result.emitted });
}

export async function manualNudgeHandler(req: Request, res: Response): Promise<void> {
  const { userId } = req.params;
  try {
    await emitManualNudge(userId);
    res.json({ ok: true });
  } catch (err: any) {
    if (err?.code === 'NOT_FOUND') {
      res.status(404).json({
        ok: false,
        error: { code: 'NOT_FOUND', message: 'Customer not found' },
      });
      return;
    }
    throw err;
  }
}
