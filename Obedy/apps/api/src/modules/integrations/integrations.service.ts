import crypto from 'crypto';
import {
  ConversationSource,
  CustomerSource,
  IntegrationSource,
  MessageDirection,
  MessageKind,
  Prisma,
  VkSessionState,
} from '@prisma/client';
import { prisma } from '../../prisma/client';
import { VkIncomingInput, VkSessionUpdateInput, VkMessageInput, VkCommentInput } from './integrations.dto';
import { createPublicOrder } from '../public/public.service';
import { getPublicMenu } from '../public/public.service';
import {
  intentRouter,
  createOrderFromConversation,
  maskForLog,
  parseContactFromText,
  MAIN_KEYBOARD,
  STATIC_REPLIES,
  detectIntent,
} from './vkBrain';
import { emitEvent } from '../events/events.service';
import { EventType } from '@prisma/client';

const hashPayload = (payload: unknown): string => {
  const json = JSON.stringify(payload);
  return crypto.createHash('sha256').update(json).digest('hex');
};

export const handleVkIncoming = async (input: VkIncomingInput) => {
  const payloadHash = hashPayload(input);

  // Idempotency via IntegrationInbox
  let inbox;
  try {
    inbox = await prisma.integrationInbox.create({
      data: {
        source: IntegrationSource.VK,
        externalId: input.externalId,
        payloadHash,
      },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002' // unique constraint
    ) {
      const existing = await prisma.integrationInbox.findUnique({
        where: {
          source_externalId: {
            source: IntegrationSource.VK,
            externalId: input.externalId,
          },
        },
      });

      return {
        ok: true,
        deduped: true as const,
        orderId: existing?.orderId ?? null,
      };
    }
    throw err;
  }

  // Resolve slotId by cityId + slotName if needed
  let slotId = input.slotId;
  if (!slotId && input.slotName) {
    const slot = await prisma.deliverySlot.findUnique({
      where: {
        cityId_name: {
          cityId: input.cityId,
          name: input.slotName,
        },
      },
    });

    if (!slot) {
      throw new Error('Slot not found for given city and name');
    }

    slotId = slot.id;
  }

  if (!slotId) {
    throw new Error('Either slotId or slotName must be provided');
  }

  const order = await createPublicOrder(
    {
      cityId: input.cityId,
      slotId,
      deliveryDate: input.deliveryDate,
      customerName: input.name,
      phone: input.phone,
      address: input.address,
      comment: input.comment,
      items: input.items,
      applyBoxPricing: input.applyBoxPricing,
      ...(input.companyId && { companyId: input.companyId }),
      ...(input.companySlug && !input.companyId && { companySlug: input.companySlug }),
    },
    { source: CustomerSource.VK },
  );

  await prisma.integrationInbox.update({
    where: { id: inbox.id },
    data: {
      orderId: order.orderId,
    },
  });

  return {
    ok: true,
    deduped: false as const,
    orderId: order.orderId,
  };
};

export const pullEvents = async (params: { since?: string; limit: number }) => {
  const { since, limit } = params;

  const where = {
    processedAt: null as null | Date,
    ...(since
      ? {
          createdAt: {
            gt: new Date(since),
          },
        }
      : {}),
  };

  const events = await prisma.eventLog.findMany({
    where,
    orderBy: {
      createdAt: 'asc',
    },
    take: limit,
  });

  return events.map((e) => ({
    id: e.id,
    type: e.type,
    payload: e.payload,
    createdAt: e.createdAt,
  }));
};

export const ackEvents = async (ids: string[]) => {
  const result = await prisma.eventLog.updateMany({
    where: {
      id: {
        in: ids,
      },
    },
    data: {
      processedAt: new Date(),
    },
  });

  return { updated: result.count };
};

export const getOrCreateVkSession = async (vkUserId: string, peerId: string) => {
  let session = await prisma.vkSession.findUnique({
    where: {
      vkUserId_peerId: { vkUserId, peerId },
    },
  });
  if (!session) {
    session = await prisma.vkSession.create({
      data: {
        vkUserId,
        peerId,
        state: VkSessionState.IDLE,
        payload: {},
      },
    });
  }
  return {
    id: session.id,
    vkUserId: session.vkUserId,
    peerId: session.peerId,
    state: session.state,
    payload: session.payload as Record<string, unknown>,
    cityId: session.cityId,
    companyId: session.companyId,
    updatedAt: session.updatedAt,
  };
};

export const updateVkSession = async (input: VkSessionUpdateInput) => {
  const session = await prisma.vkSession.upsert({
    where: {
      vkUserId_peerId: { vkUserId: input.vkUserId, peerId: input.peerId },
    },
    create: {
      vkUserId: input.vkUserId,
      peerId: input.peerId,
      state: input.state as VkSessionState,
      payload: (input.payload ?? {}) as Prisma.InputJsonValue,
      cityId: input.cityId ?? undefined,
      companyId: input.companyId ?? undefined,
    },
    update: {
      state: input.state as VkSessionState,
      payload: (input.payload ?? {}) as Prisma.InputJsonValue,
      ...(input.cityId !== undefined && { cityId: input.cityId }),
      ...(input.companyId !== undefined && { companyId: input.companyId }),
    },
  });
  return {
    id: session.id,
    vkUserId: session.vkUserId,
    peerId: session.peerId,
    state: session.state,
    payload: session.payload as Record<string, unknown>,
    cityId: session.cityId,
    companyId: session.companyId,
    updatedAt: session.updatedAt,
  };
};

export const resetVkSession = async (vkUserId: string, peerId: string) => {
  await prisma.vkSession.updateMany({
    where: { vkUserId, peerId },
    data: { state: VkSessionState.IDLE, payload: {} },
  });
  return getOrCreateVkSession(vkUserId, peerId);
};

const VK_MESSAGE_SOURCE = 'vk';

export async function handleVkMessage(input: VkMessageInput) {
  try {
    await prisma.integrationInboxMessage.create({
      data: { source: VK_MESSAGE_SOURCE, externalId: input.externalId },
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      return {
        ok: true,
        deduped: true as const,
        reply: { text: '' },
        intent: 'UNKNOWN' as const,
      };
    }
    throw err;
  }

  const conversation = await prisma.conversation.upsert({
    where: {
      source_externalUserId: { source: ConversationSource.VK, externalUserId: input.vkUserId },
    },
    create: {
      source: ConversationSource.VK,
      externalUserId: input.vkUserId,
      peerId: input.peerId,
    },
    update: {
      peerId: input.peerId,
      lastMessageAt: new Date(),
    },
  });

  const storedText = maskForLog(input.text);
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      direction: MessageDirection.INBOUND,
      kind: input.payload ? MessageKind.BUTTON : MessageKind.TEXT,
      text: storedText,
      meta: input.payload ? (input.payload as Prisma.InputJsonValue) : undefined,
    },
  });

  const stateData = (conversation.stateData || {}) as Record<string, unknown>;

  if (conversation.state === 'CONFIRMING_ORDER' && !input.payload?.action) {
    const contact = parseContactFromText(input.text);
    if (contact) {
      try {
        const { orderId } = await createOrderFromConversation(
          conversation.id,
          contact.phone,
          contact.name,
          contact.address,
        );
        return {
          ok: true,
          deduped: false as const,
          reply: {
            text: `Заказ оформлен. Номер заказа: ${orderId}. Ожидайте доставку.`,
            keyboard: MAIN_KEYBOARD,
          },
          intent: 'ORDER_FLOW' as const,
        };
      } catch (e) {
        return {
          ok: true,
          deduped: false as const,
          reply: {
            text: 'Не удалось оформить заказ. Проверьте данные и попробуйте снова или оформите на сайте.',
          },
          intent: 'ORDER_FLOW' as const,
        };
      }
    }
  }

  const result = await intentRouter(
    conversation.id,
    conversation.state,
    stateData,
    input.text,
    input.payload ?? null,
    input.peerId,
  );

  const nextState = result.nextState ?? conversation.state;
  const nextStateData = result.stateData !== undefined ? result.stateData : conversation.stateData;

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      state: nextState,
      ...(nextStateData !== undefined && { stateData: nextStateData as Prisma.InputJsonValue }),
      lastMessageAt: new Date(),
    },
  });

  if (result.handoffOperator) {
    await emitEvent({
      type: EventType.OPERATOR_REPLY,
      payload: {
        conversationId: conversation.id,
        peerId: input.peerId,
        vkUserId: input.vkUserId,
        reason: 'complaint',
        textPreview: storedText.slice(0, 100),
      },
    });
  }

  return {
    ok: true,
    deduped: false as const,
    reply: result.reply,
    intent: result.intent,
  };
}

export async function handleVkComment(input: VkCommentInput) {
  const intent = detectIntent(input.text, null);
  let text = STATIC_REPLIES.UNKNOWN;
  if (intent === 'COMPLAINT') text = STATIC_REPLIES.COMPLAINT;
  else if (intent === 'MENU_REQUEST' || intent === 'QUESTION') text = STATIC_REPLIES.MENU_REQUEST;
  return {
    ok: true,
    reply: { text },
    intent,
  };
}

export async function getVkMenu(params: { cityId: string; slotName: string; date: string; limitPerCategory?: number }) {
  const { cityId, date, limitPerCategory = 10 } = params;
  const slot = await prisma.deliverySlot.findFirst({
    where: { cityId, name: params.slotName },
    select: { id: true },
  });
  const slotId = slot?.id ?? (await prisma.deliverySlot.findFirst({ where: { cityId }, select: { id: true } }))?.id;
  if (!slotId) return null;
  const menu = await getPublicMenu({ cityId, slotId, date });
  if (!menu) return null;
  const limit = Math.min(limitPerCategory, 50);
  const categories: Record<string, Array<{ id: string; name: string; price: number; lineType: string }>> = {};
  for (const [cat, items] of Object.entries(menu.categories)) {
    const list = Array.isArray(items) ? items : [];
    categories[cat] = list.slice(0, limit).map((d: unknown) => {
      const x = d as { id: string; name: string; price?: number; lineType?: string };
      return { id: x.id, name: x.name, price: x.price ?? 0, lineType: x.lineType ?? '' };
    });
  }
  return {
    date: menu.date,
    city: menu.city,
    slot: menu.slot,
    boxPricing: menu.boxPricing,
    categories,
  };
}

