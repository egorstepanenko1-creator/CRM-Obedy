import { prisma } from '../../prisma/client';
import type { UpdatePushTemplateBody } from './pushTemplates.dto';

export async function listPushTemplates() {
  return prisma.pushTemplate.findMany({
    orderBy: { code: 'asc' },
  });
}

export async function updatePushTemplate(id: string, body: UpdatePushTemplateBody) {
  const data: Parameters<typeof prisma.pushTemplate.update>[0]['data'] = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.body !== undefined) data.body = body.body;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  return prisma.pushTemplate.update({
    where: { id },
    data,
  });
}

export async function getPushTemplateById(id: string) {
  return prisma.pushTemplate.findUnique({
    where: { id },
  });
}

export async function getPushTemplateByCode(code: string) {
  const t = await prisma.pushTemplate.findUnique({
    where: { code },
  });
  return t?.isActive ? t : null;
}
