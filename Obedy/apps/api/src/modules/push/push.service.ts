import { DevicePlatform } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { normalizePhone } from '../../utils/phone';
import type { RegisterDeviceBody } from './push.dto';
import { getPushProvider } from './pushProvider';

export async function registerDevice(
  body: RegisterDeviceBody,
  userId?: string
): Promise<void> {
  const phone = normalizePhone(body.phone);
  const platform = body.platform as DevicePlatform;
  await prisma.deviceToken.upsert({
    where: {
      platform_token: {
        platform,
        token: body.token,
      },
    },
    update: {
      userId: userId ?? null,
      phone,
      isActive: true,
      lastSeenAt: new Date(),
    },
    create: {
      userId: userId ?? null,
      phone,
      platform,
      token: body.token,
    },
  });
}

export async function getActiveTokensByPhone(phone: string): Promise<string[]> {
  const rows = await prisma.deviceToken.findMany({
    where: { phone: normalizePhone(phone), isActive: true },
    select: { token: true },
  });
  return rows.map((r) => r.token);
}

export async function getActiveTokensByUserIds(userIds: string[]): Promise<string[]> {
  if (userIds.length === 0) return [];
  const rows = await prisma.deviceToken.findMany({
    where: { userId: { in: userIds }, isActive: true },
    select: { token: true },
  });
  return rows.map((r) => r.token);
}

export async function sendPushToPhones(
  phones: string[],
  title: string,
  body: string
): Promise<{ sent: number; failed: number }> {
  const tokens: string[] = [];
  for (const phone of phones) {
    const t = await getActiveTokensByPhone(phone);
    tokens.push(...t);
  }
  const unique = [...new Set(tokens)];
  const provider = getPushProvider();
  const result = await provider.send(unique, { title, body });
  return { sent: result.sent, failed: result.failed };
}

export async function sendPushToUserIds(
  userIds: string[],
  title: string,
  body: string
): Promise<{ sent: number; failed: number }> {
  const tokens = await getActiveTokensByUserIds(userIds);
  const provider = getPushProvider();
  const result = await provider.send(tokens, { title, body });
  return { sent: result.sent, failed: result.failed };
}
