import { Request, Response } from 'express';
import { listPushTemplates, updatePushTemplate, getPushTemplateById } from './pushTemplates.service';
import { UpdatePushTemplateSchema } from './pushTemplates.dto';

function toApi(t: { id: string; code: string; title: string; body: string; isActive: boolean; createdAt: Date }) {
  return {
    id: t.id,
    code: t.code,
    title: t.title,
    body: t.body,
    isActive: t.isActive,
    createdAt: t.createdAt.toISOString(),
  };
}

export async function getPushTemplatesHandler(_req: Request, res: Response): Promise<void> {
  const list = await listPushTemplates();
  res.json({ ok: true, templates: list.map(toApi) });
}

export async function patchPushTemplateHandler(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const body = UpdatePushTemplateSchema.parse(req.body);
  const existing = await getPushTemplateById(id);
  if (!existing) {
    res.status(404).json({ ok: false, error: { code: 'PUSH_TEMPLATE_NOT_FOUND', message: 'Шаблон не найден' } });
    return;
  }
  const updated = await updatePushTemplate(id, body);
  res.json({ ok: true, template: toApi(updated) });
}
