import { prisma } from '../../prisma/client';
import { emitEvent } from '../events/events.service';
import { EventType } from '@prisma/client';

function maskVkUserId(vkUserId: string): string {
  if (vkUserId.length <= 4) return '****';
  return vkUserId.slice(0, 2) + '****' + vkUserId.slice(-2);
}

export async function listConversations(limit: number) {
  const list = await prisma.conversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    take: limit,
    select: {
      id: true,
      externalUserId: true,
      peerId: true,
      state: true,
      lastMessageAt: true,
      createdAt: true,
    },
  });
  return list.map((c) => ({
    id: c.id,
    externalUserIdMasked: maskVkUserId(c.externalUserId),
    peerId: c.peerId,
    state: c.state,
    lastMessageAt: c.lastMessageAt,
    createdAt: c.createdAt,
  }));
}

export async function getConversationById(id: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!conv) return null;
  return {
    id: conv.id,
    externalUserIdMasked: maskVkUserId(conv.externalUserId),
    peerId: conv.peerId,
    state: conv.state,
    lastMessageAt: conv.lastMessageAt,
    messages: conv.messages.map((m) => ({
      id: m.id,
      direction: m.direction,
      kind: m.kind,
      text: m.text,
      createdAt: m.createdAt,
    })),
  };
}

export async function replyToConversation(conversationId: string, text: string, operatorUserId: string) {
  const conv = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conv) return null;
  await prisma.message.create({
    data: {
      conversationId,
      direction: 'OUTBOUND',
      kind: 'TEXT',
      text: text.slice(0, 2000),
    },
  });
  await emitEvent({
    type: EventType.OPERATOR_REPLY,
    payload: {
      conversationId,
      peerId: conv.peerId,
      vkUserId: conv.externalUserId,
      text,
    },
    userId: operatorUserId,
  });
  return { ok: true };
}
