import { Request, Response } from 'express';
import { listSuppliers, createSupplier, importPrices, getPurchaseRecommendation } from './suppliers.service';
import {
  CreateSupplierSchema,
  ImportPriceBodySchema,
  PurchasesRecommendationQuerySchema,
} from './suppliers.dto';

export async function listSuppliersHandler(_req: Request, res: Response): Promise<void> {
  const list = await listSuppliers();
  res.json({ ok: true, suppliers: list });
}

export async function createSupplierHandler(req: Request, res: Response): Promise<void> {
  const body = CreateSupplierSchema.parse(req.body);
  const created = await createSupplier(body.name, body.contact);
  res.status(201).json({ ok: true, supplier: { id: created.id, name: created.name, contact: created.contact } });
}

export async function importPriceHandler(req: Request, res: Response): Promise<void> {
  const body = ImportPriceBodySchema.parse(req.body);
  const result = await importPrices(body);
  res.json({ ok: true, imported: result.imported });
}

export async function purchaseRecommendationHandler(req: Request, res: Response): Promise<void> {
  const q = PurchasesRecommendationQuerySchema.parse(req.query);
  const data = await getPurchaseRecommendation(q.date, q.cityId);
  res.json({ ok: true, ...data });
}
