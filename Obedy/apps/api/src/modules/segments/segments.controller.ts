import { Request, Response } from 'express';
import { refreshAllSegments } from './segments.service';

export async function refreshSegmentsHandler(_req: Request, res: Response): Promise<void> {
  const result = await refreshAllSegments();
  res.json({ ok: true, updated: result.updated });
}
