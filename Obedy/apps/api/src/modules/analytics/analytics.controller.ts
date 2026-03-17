import { Request, Response } from 'express';
import { getCampaignsSummary, getFinanceSummary, getOverviewSummary } from './analytics.service';

export async function getCampaignsHandler(_req: Request, res: Response): Promise<void> {
  const summary = await getCampaignsSummary();
  res.json({ ok: true, ...summary });
}

export async function getFinanceSummaryHandler(req: Request, res: Response): Promise<void> {
  const date = req.query.date as string | undefined;
  const summary = await getFinanceSummary(date);
  res.json({ ok: true, ...summary });
}

export async function getOverviewHandler(_req: Request, res: Response): Promise<void> {
  const summary = await getOverviewSummary();
  res.json({ ok: true, ...summary });
}
