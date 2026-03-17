/**
 * VK communication brain: rule-based intent router + state machine.
 * No PII leakage; no hallucinated prices; strict templates.
 */

import type { ConversationState, IntentType } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateToDateKey } from '../../utils/date';
import { getPublicMenu } from '../public/public.service';
import { createPublicOrder } from '../public/public.service';
import { CustomerSource } from '@prisma/client';
import { env } from '../../config/env';

const MASK_PHONE = (s: string) => s.replace(/(\d{3})\d+(\d{4})/, '$1******$2');

export type IntentResult = {
  intent: IntentType;
  reply: {
    text: string;
    keyboard?: Record<string, unknown>;
    actions?: string[];
  };
  nextState?: ConversationState;
  stateData?: Prisma.InputJsonValue;
  createOrder?: boolean;
  handoffOperator?: boolean;
};

const COMPLAINT_KEYWORDS = [
  'плохо',
  'отрав',
  'жалоб',
  'не привезли',
  'холодное',
  'испорчен',
  'ужас',
  'кошмар',
];
const MENU_KEYWORDS = ['меню', 'что сегодня', 'что завтра', 'блюда', 'заказ'];
const SUBSCRIPTION_KEYWORDS = ['подписк', 'подпис'];
const HELP_KEYWORDS = ['помощ', 'как заказ', 'как оформить', 'как оплат'];
const ABOUT_KEYWORDS = ['о нас', 'контакт', 'телефон', 'адрес', 'где вы'];

function normalizeText(t: string): string {
  return t.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function detectIntent(
  text: string,
  payload?: Record<string, unknown> | null,
): IntentType {
  if (payload && typeof payload.action === 'string') {
    if (
      ['select_slot', 'select_category', 'select_dish', 'add_dish', 'confirm_order', 'cancel'].includes(
        payload.action as string,
      )
    ) {
      return 'ORDER_FLOW';
    }
  }

  const n = normalizeText(text);
  if (COMPLAINT_KEYWORDS.some((k) => n.includes(k))) return 'COMPLAINT';
  if (HELP_KEYWORDS.some((k) => n.includes(k))) return 'HELP';
  if (MENU_KEYWORDS.some((k) => n.includes(k))) return 'MENU_REQUEST';
  if (SUBSCRIPTION_KEYWORDS.some((k) => n.includes(k))) return 'SUBSCRIPTION_INFO';
  if (ABOUT_KEYWORDS.some((k) => n.includes(k))) return 'ABOUT';
  if (n.length <= 2 || n === 'привет' || n === 'start' || n === 'начать') return 'MENU_REQUEST';

  return 'QUESTION';
}

export const MAIN_KEYBOARD = {
  one_time: false,
  buttons: [
    [{ action: { type: 'text', label: 'Сегодня', payload: JSON.stringify({ action: 'select_slot', slot: 'today' }) } }],
    [{ action: { type: 'text', label: 'Завтра', payload: JSON.stringify({ action: 'select_slot', slot: 'tomorrow' }) } }],
    [
      { action: { type: 'text', label: 'Подписка', payload: JSON.stringify({ action: 'subscription' }) } },
      { action: { type: 'text', label: 'Помощь', payload: JSON.stringify({ action: 'help' }) } },
      { action: { type: 'text', label: 'О нас', payload: JSON.stringify({ action: 'about' }) } },
    ],
  ],
};

export const STATIC_REPLIES: Record<IntentType, string> = {
  ORDER_FLOW: '',
  MENU_REQUEST: 'Выберите день доставки или откройте полное меню на сайте.',
  QUESTION: 'Опишите вопрос подробнее или перейдите на сайт — там можно оформить заказ.',
  COMPLAINT: 'Передаю оператору. Скоро с вами свяжутся.',
  SUBSCRIPTION_INFO: 'Подписка: доставки по расписанию, оплата при получении. Подробности на сайте в разделе «Подписка».',
  ABOUT: 'Мы — доставка здорового питания. Минимальный заказ 300 ₽. Оплата при получении. Подробности и меню на сайте.',
  HELP: 'Заказ: выберите день и блюда кнопками или оформите на сайте. Минимум 300 ₽. Оплата при получении.',
  UNKNOWN: 'Используйте кнопки для заказа или перейдите на сайт.',
};

export async function intentRouter(
  conversationId: string,
  state: ConversationState,
  stateData: Record<string, unknown> | null,
  text: string,
  payload: Record<string, unknown> | null,
  peerId: string,
): Promise<IntentResult> {
  const intent = detectIntent(text, payload);

  if (intent === 'COMPLAINT') {
    return {
      intent: 'COMPLAINT',
      reply: { text: STATIC_REPLIES.COMPLAINT },
      nextState: 'HANDOFF_OPERATOR',
      handoffOperator: true,
    };
  }

  if (intent === 'MENU_REQUEST' || intent === 'ABOUT' || intent === 'HELP' || intent === 'SUBSCRIPTION_INFO') {
    return {
      intent,
      reply: {
        text: STATIC_REPLIES[intent],
        keyboard: MAIN_KEYBOARD,
      },
    };
  }

  if (intent === 'QUESTION') {
    const fallback = STATIC_REPLIES.QUESTION;
    if (env.OPENAI_API_KEY) {
      try {
        const ai = await faqFallback(text);
        return {
          intent: 'QUESTION',
          reply: {
            text: ai ?? fallback,
            keyboard: MAIN_KEYBOARD,
          },
        };
      } catch {
        return {
          intent: 'QUESTION',
          reply: { text: fallback, keyboard: MAIN_KEYBOARD },
        };
      }
    }
    return {
      intent: 'QUESTION',
      reply: { text: fallback, keyboard: MAIN_KEYBOARD },
    };
  }

  if (intent === 'ORDER_FLOW') {
    return await stateMachineStep(conversationId, state, stateData, text, payload, peerId);
  }

  return {
    intent: 'UNKNOWN',
    reply: { text: STATIC_REPLIES.UNKNOWN, keyboard: MAIN_KEYBOARD },
  };
}

async function stateMachineStep(
  conversationId: string,
  state: ConversationState,
  stateData: Record<string, unknown> | null,
  text: string,
  payload: Record<string, unknown> | null,
  peerId: string,
): Promise<IntentResult> {
  const action = payload?.action as string | undefined;

  if (action === 'cancel') {
    return {
      intent: 'ORDER_FLOW',
      reply: { text: 'Заказ отменён. Выберите день или перейдите на сайт.', keyboard: MAIN_KEYBOARD },
      nextState: 'IDLE',
      stateData: {},
    };
  }

  if (state === 'IDLE' || state === 'BROWSING_MENU') {
    if (action === 'select_slot') {
      const slot = (payload?.slot as string) || 'tomorrow';
      const deliveryDate = slot === 'today' ? dateToDateKey(new Date()) : dateToDateKey(new Date(Date.now() + 86400000));
      const firstCity = await prisma.city.findFirst({ where: { isActive: true }, select: { id: true } });
      if (!firstCity) {
        return {
          intent: 'ORDER_FLOW',
          reply: { text: 'Нет доступных городов. Напишите оператору.', keyboard: MAIN_KEYBOARD },
        };
      }
      const slotName = slot === 'today' ? 'today_day' : 'tomorrow_day';
      const slotRow = await prisma.deliverySlot.findFirst({
        where: { cityId: firstCity.id, name: slotName },
        select: { id: true },
      });
      const slotId = slotRow?.id ?? (await prisma.deliverySlot.findFirst({ where: { cityId: firstCity.id }, select: { id: true } }))?.id;
      if (!slotId) {
        return {
          intent: 'ORDER_FLOW',
          reply: { text: 'Слот не найден. Выберите другой день.', keyboard: MAIN_KEYBOARD },
        };
      }
      const data = {
        slot,
        deliveryDate,
        cityId: firstCity.id,
        slotId,
        items: [] as Array<{ dishId: string; qty: number }>,
      };
      const categoriesKeyboard = {
        one_time: false,
        buttons: [
          [{ action: { type: 'text', label: 'Суп', payload: JSON.stringify({ action: 'select_category', category: 'SOUP' }) } }],
          [{ action: { type: 'text', label: 'Горячее', payload: JSON.stringify({ action: 'select_category', category: 'MAIN' }) } }],
          [{ action: { type: 'text', label: 'Салат', payload: JSON.stringify({ action: 'select_category', category: 'SALAD' }) } }],
          [{ action: { type: 'text', label: 'Добавки', payload: JSON.stringify({ action: 'select_category', category: 'EXTRA' }) } }],
          [{ action: { type: 'text', label: 'Отмена', payload: JSON.stringify({ action: 'cancel' }) } }],
        ],
      };
      return {
        intent: 'ORDER_FLOW',
        reply: {
          text: `Доставка: ${slot === 'today' ? 'сегодня' : 'завтра'}. Выберите категорию.`,
          keyboard: categoriesKeyboard,
        },
        nextState: 'SELECTING_CATEGORY',
        stateData: data,
      };
    }
    return {
      intent: 'ORDER_FLOW',
      reply: { text: 'Выберите день доставки кнопкой.', keyboard: MAIN_KEYBOARD },
    };
  }

  if (state === 'SELECTING_CATEGORY') {
    if (action === 'select_category') {
      const category = payload?.category as string;
      const data = (stateData || {}) as Record<string, unknown>;
      const cityId = data.cityId as string;
      const slotId = data.slotId as string;
      const deliveryDate = data.deliveryDate as string;
      const items = (data.items as Array<{ dishId: string; qty: number }>) || [];
      if (!cityId || !slotId || !deliveryDate) {
        return {
          intent: 'ORDER_FLOW',
          reply: { text: 'Ошибка. Начните заново.', keyboard: MAIN_KEYBOARD },
          nextState: 'IDLE',
          stateData: {},
        };
      }
      const menu = await getPublicMenu({ cityId, slotId, date: deliveryDate });
      if (!menu) {
        return {
          intent: 'ORDER_FLOW',
          reply: { text: 'Меню на эту дату недоступно. Выберите другой день.', keyboard: MAIN_KEYBOARD },
          nextState: 'IDLE',
          stateData: {},
        };
      }
      const catList = menu.categories[category as keyof typeof menu.categories];
      const dishes = (Array.isArray(catList) ? catList.slice(0, 10) : []) as Array<{ id: string; name: string; price?: number }>;
      const buttons = dishes.map((d) => ({
        action: {
          type: 'text' as const,
          label: `${d.name} — ${d.price ?? '?'} ₽`,
          payload: JSON.stringify({ action: 'add_dish', dishId: d.id }),
        },
      }));
      buttons.push({
        action: { type: 'text' as const, label: 'Отмена', payload: JSON.stringify({ action: 'cancel' }) },
      });
      const keyboard = {
        one_time: false,
        buttons: buttons.map((b) => [b]),
      };
      return {
        intent: 'ORDER_FLOW',
        reply: {
          text: `Категория: ${category}. Выберите блюдо (пока до 10).`,
          keyboard,
        },
        nextState: 'SELECTING_DISH',
        stateData: { ...data, lastCategory: category, items },
      };
    }
  }

  if (state === 'SELECTING_DISH') {
    if (action === 'add_dish') {
      const dishId = payload?.dishId as string;
      const data = (stateData || {}) as Record<string, unknown>;
      const items = ((data.items as Array<{ dishId: string; qty: number }>) || []).slice();
      const existing = items.find((i) => i.dishId === dishId);
      if (existing) existing.qty += 1;
      else items.push({ dishId, qty: 1 });
      const newData = { ...data, items };
      const totalItems = items.reduce((s, i) => s + i.qty, 0);
      const confirmKeyboard = {
        one_time: false,
        buttons: [
          [{ action: { type: 'text', label: 'Подтвердить заказ', payload: JSON.stringify({ action: 'confirm_order' }) } }],
          [{ action: { type: 'text', label: 'Ещё блюда', payload: JSON.stringify({ action: 'select_category', category: (data.lastCategory as string) || 'SOUP' }) } }],
          [{ action: { type: 'text', label: 'Отмена', payload: JSON.stringify({ action: 'cancel' }) } }],
        ],
      };
      return {
        intent: 'ORDER_FLOW',
        reply: {
          text: `В корзине ${totalItems} блюд. Подтвердите заказ или добавьте ещё.`,
          keyboard: confirmKeyboard,
        },
        nextState: 'CONFIRMING_ORDER',
        stateData: newData,
      };
    }
  }

  if (state === 'CONFIRMING_ORDER') {
    if (action === 'confirm_order') {
      const data = (stateData || {}) as Record<string, unknown>;
      const items = data.items as Array<{ dishId: string; qty: number }>;
      if (!items?.length) {
        return {
          intent: 'ORDER_FLOW',
          reply: { text: 'Корзина пуста. Начните заново.', keyboard: MAIN_KEYBOARD },
          nextState: 'IDLE',
          stateData: {},
        };
      }
      return {
        intent: 'ORDER_FLOW',
        reply: { text: 'Напишите в одном сообщении: телефон, имя и адрес доставки (например: 79991234567 Иван ул. Ленина 1).' },
        nextState: 'CONFIRMING_ORDER',
        stateData: data as Prisma.InputJsonValue,
        createOrder: false,
      };
    }
    // Fall through: if no button action, we might have contact text (handled in handler)
  }

  return {
    intent: 'ORDER_FLOW',
    reply: { text: 'Используйте кнопки для выбора.', keyboard: MAIN_KEYBOARD },
  };
}

/** Build order from conversation stateData and contact info; call createPublicOrder. */
export async function createOrderFromConversation(
  conversationId: string,
  phone: string,
  name: string,
  address: string,
): Promise<{ orderId: string }> {
  const conv = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conv || conv.state !== 'CONFIRMING_ORDER') {
    throw new Error('Conversation not in CONFIRMING_ORDER');
  }
  const data = (conv.stateData || {}) as Record<string, unknown>;
  const cityId = data.cityId as string;
  const slotId = data.slotId as string;
  const deliveryDate = data.deliveryDate as string;
  const items = data.items as Array<{ dishId: string; qty: number }>;
  const companyId = conv.companyId ?? undefined;
  const companySlug = undefined;

  if (!cityId || !slotId || !deliveryDate || !items?.length) {
    throw new Error('Missing order data in conversation');
  }

  const order = await createPublicOrder(
    {
      cityId,
      slotId,
      deliveryDate,
      customerName: name,
      phone,
      address,
      items: items.map((i) => ({ dishId: i.dishId, qty: i.qty })),
      applyBoxPricing: false,
      ...(companyId ? { companyId } : {}),
      ...(companySlug ? { companySlug } : {}),
    },
    { source: CustomerSource.VK },
  );

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { state: 'IDLE', stateData: Prisma.JsonNull },
  });

  return { orderId: order.orderId };
}

/** OpenAI FAQ fallback — strict system prompt, short answers, no prices/promises. */
async function faqFallback(userText: string): Promise<string | null> {
  if (!env.OPENAI_API_KEY) return null;
  const systemPrompt = `You are a support assistant for a food delivery service. Rules:
- Answer only about: delivery slots, how to order, payment on delivery, minimum order 300 RUB, general contacts, subscription info.
- Do NOT invent prices, delivery times, or promises.
- Keep answers very short (1-3 sentences).
- If unsure or question is outside scope, say: "Уточните на сайте или напишите оператору" and do not invent details.
- Do not ask for phone or address in the answer.`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userText.slice(0, 500) },
      ],
      max_tokens: 150,
      temperature: 0.3,
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = json.choices?.[0]?.message?.content?.trim();
  return content && content.length <= 300 ? content : null;
}

export function maskForLog(text: string): string {
  return text.replace(/\d{10,}/g, (m) => MASK_PHONE(m)).slice(0, 200);
}

/** Parse "phone name address" from one message. Phone: 7/8 + 10 digits or +7... */
export function parseContactFromText(text: string): { phone: string; name: string; address: string } | null {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  const phoneMatch = trimmed.match(/(?:\+7|8|7)(\d{10})\b/);
  if (!phoneMatch) return null;
  const phone = '+7' + phoneMatch[1];
  const before = trimmed.slice(0, phoneMatch.index).trim();
  const after = trimmed.slice((phoneMatch.index ?? 0) + phoneMatch[0].length).trim();
  const parts = after.split(/\s+/);
  if (parts.length < 2) return null;
  const name = parts[0];
  const address = parts.slice(1).join(' ');
  if (!name || name.length < 2 || !address || address.length < 5) return null;
  return { phone, name, address };
}
