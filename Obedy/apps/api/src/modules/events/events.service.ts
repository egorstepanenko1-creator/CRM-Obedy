import { EventType, Prisma } from '@prisma/client';
import { prisma } from '../../prisma/client';

interface EmitEventParams {
  type: EventType;
  payload: Record<string, unknown>;
  userId?: string;
  orderId?: string;
}

export const emitEvent = async ({ type, payload, userId, orderId }: EmitEventParams): Promise<void> => {
  await prisma.eventLog.create({
    data: {
      type,
      payload: payload as Prisma.InputJsonValue,
      userId,
      orderId,
    },
  });
};

