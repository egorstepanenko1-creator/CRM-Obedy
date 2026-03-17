import { Request, Response } from 'express';
import {
  listPromoBanners,
  createPromoBanner,
  updatePromoBanner,
  getPromoBannerById,
} from './promos.service';
import { CreatePromoBannerSchema, UpdatePromoBannerSchema } from './promos.dto';

function toApiBanner(b: { id: string; title: string; description: string | null; imageUrl: string | null; linkUrl: string | null; isActive: boolean; position: number; startDate: Date | null; endDate: Date | null; createdAt: Date }) {
  return {
    id: b.id,
    title: b.title,
    description: b.description ?? undefined,
    imageUrl: b.imageUrl ?? undefined,
    linkUrl: b.linkUrl ?? undefined,
    isActive: b.isActive,
    position: b.position,
    startDate: b.startDate ? b.startDate.toISOString().slice(0, 10) : undefined,
    endDate: b.endDate ? b.endDate.toISOString().slice(0, 10) : undefined,
    createdAt: b.createdAt.toISOString(),
  };
}

export async function getPromosAdminHandler(_req: Request, res: Response): Promise<void> {
  const list = await listPromoBanners();
  res.json({ ok: true, promos: list.map(toApiBanner) });
}

export async function createPromoHandler(req: Request, res: Response): Promise<void> {
  const body = CreatePromoBannerSchema.parse(req.body);
  const created = await createPromoBanner(body);
  res.status(201).json({ ok: true, promo: toApiBanner(created) });
}

export async function updatePromoHandler(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const body = UpdatePromoBannerSchema.parse(req.body);
  const existing = await getPromoBannerById(id);
  if (!existing) {
    res.status(404).json({ ok: false, error: { code: 'PROMO_NOT_FOUND', message: 'Banner not found' } });
    return;
  }
  const updated = await updatePromoBanner(id, body);
  res.json({ ok: true, promo: toApiBanner(updated) });
}
