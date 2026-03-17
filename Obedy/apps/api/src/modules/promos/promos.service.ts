import { prisma } from '../../prisma/client';
import { dateKeyToUtcMidnight } from '../../utils/date';
import type { CreatePromoBannerBody, UpdatePromoBannerBody } from './promos.dto';

function parseOptionalDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  return dateKeyToUtcMidnight(s);
}

export async function listPromoBanners() {
  return prisma.promoBanner.findMany({
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createPromoBanner(body: CreatePromoBannerBody) {
  return prisma.promoBanner.create({
    data: {
      title: body.title,
      description: body.description ?? null,
      imageUrl: body.imageUrl ?? null,
      linkUrl: body.linkUrl ?? null,
      isActive: body.isActive ?? true,
      position: body.position ?? 0,
      startDate: parseOptionalDate(body.startDate ?? undefined),
      endDate: parseOptionalDate(body.endDate ?? undefined),
    },
  });
}

export async function updatePromoBanner(id: string, body: UpdatePromoBannerBody) {
  const data: Parameters<typeof prisma.promoBanner.update>[0]['data'] = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.description !== undefined) data.description = body.description;
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl;
  if (body.linkUrl !== undefined) data.linkUrl = body.linkUrl;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  if (body.position !== undefined) data.position = body.position;
  if (body.startDate !== undefined) data.startDate = parseOptionalDate(body.startDate);
  if (body.endDate !== undefined) data.endDate = parseOptionalDate(body.endDate);

  return prisma.promoBanner.update({
    where: { id },
    data,
  });
}

export async function getPromoBannerById(id: string) {
  return prisma.promoBanner.findUnique({
    where: { id },
  });
}
