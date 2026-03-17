/**
 * Fixtures for NEXT_PUBLIC_USE_MOCK=true. No secrets; safe for client bundle.
 */

import { DOMAIN } from "./domainConfig";

export const MOCK_CITY_CHEBARKUL_ID = "chebarkul";

export const mockCities = {
  cities: [{ id: MOCK_CITY_CHEBARKUL_ID, name: "Чебаркуль" }],
};

export const mockPromos: { id: string; title: string; description?: string; imageUrl?: string; linkUrl?: string; position: number }[] = [
  { id: "mock-promo-1", title: `Бесплатная доставка от ${DOMAIN.FREE_DELIVERY_THRESHOLD} ₽`, description: `Оформите заказ от ${DOMAIN.FREE_DELIVERY_THRESHOLD} ₽ — доставка бесплатно.`, position: 0 },
  { id: "mock-promo-2", title: "Суп + горячее = скидка", description: "Комбо по выгодной цене.", position: 1 },
];

/** Строго 3 слота: 11:00–12:00, 12:00–13:00 (перегружен), 14:00–15:00 */
export const mockSlots = {
  slots: [
    { id: "mock-slot-1", name: "11:00–12:00", cutoffTime: "20:00", startTime: "11:00", endTime: "12:00", priceModifier: 0, remaining: 25 },
    { id: "mock-slot-2", name: "12:00–13:00", cutoffTime: "20:00", startTime: "12:00", endTime: "13:00", priceModifier: 20, remaining: 0 },
    { id: "mock-slot-3", name: "14:00–15:00", cutoffTime: "20:00", startTime: "14:00", endTime: "15:00", priceModifier: 0, remaining: 18 },
  ],
};

const baseDishes = {
  SOUP: [
    { id: "mock-soup-1", name: "Солянка отборная с вялеными томатами", category: "SOUP" as const, price: 290, weightGrams: 350, lineType: "BALANCE" as const, description: "Густой суп с мясом и томатами", isAvailable: true },
    { id: "mock-soup-2", name: "Куриный суп с лапшой и зеленью", category: "SOUP" as const, price: 250, weightGrams: 350, lineType: "BALANCE" as const, description: "Лёгкий бульон с курицей", isAvailable: true },
  ],
  MAIN: [
    { id: "mock-main-1", name: "Мясо по-французски с картофелем", category: "MAIN" as const, price: 350, weightGrams: 400, lineType: "MASS" as const, description: "Запечённое мясо под сыром", isAvailable: true },
    { id: "mock-main-2", name: "Куриное бедро с овощами и травами", category: "MAIN" as const, price: 320, weightGrams: 380, lineType: "BALANCE" as const, description: "Запечённая курица с сезонными овощами", isAvailable: true },
  ],
  SALAD: [
    { id: "mock-salad-1", name: "Салат с курицей и соусом песто", category: "SALAD" as const, price: 270, weightGrams: 280, lineType: "BALANCE" as const, description: "Свежие овощи, курица, песто", isAvailable: true },
    { id: "mock-salad-2", name: "Паштет из куриной печени с повидлом из ягод", category: "SALAD" as const, price: 260, weightGrams: 220, lineType: "BALANCE" as const, description: "Закуска с тостами", isAvailable: true },
  ],
  EXTRA: [
    { id: "mock-extra-1", name: "Протеиновый батончик", category: "EXTRA" as const, price: 100, weightGrams: 50, lineType: "SLIM" as const, description: "Перекус", isAvailable: true },
    { id: "mock-extra-2", name: "Курник", category: "EXTRA" as const, price: 280, weightGrams: 300, lineType: "BALANCE" as const, description: "Пирог с курицей и грибами", isAvailable: true },
    { id: "mock-extra-3", name: "Каша", category: "EXTRA" as const, price: 150, weightGrams: 250, lineType: "BALANCE" as const, description: "Каша на выбор", isAvailable: true },
  ],
};

export const mockMenuToday = {
  date: "2026-03-04",
  city: { id: MOCK_CITY_CHEBARKUL_ID, name: "Чебаркуль" },
  slot: { id: "mock-slot-1", name: "11:00–12:00", cutoffTime: "20:00", startTime: "11:00", endTime: "12:00" },
  boxPricing: { price: 300 },
  categories: baseDishes,
};

export const mockMenuTomorrow = {
  date: "2026-03-05",
  city: { id: MOCK_CITY_CHEBARKUL_ID, name: "Чебаркуль" },
  slot: { id: "mock-slot-1", name: "11:00–12:00", cutoffTime: "20:00", startTime: "11:00", endTime: "12:00" },
  boxPricing: { price: 300 },
  categories: baseDishes,
};

/** Один заказ «на завтра» для отображения во вкладке Заказы (NEW, слот 11:00–12:00). */
export const mockOrders = {
  orders: [
    {
      id: "mock-order-1",
      orderNumber: "1042",
      customerName: "Иван Петров",
      phone: "+79001234567",
      address: "ул. Примерная, 1, кв. 1",
      comment: null,
      status: "NEW",
      deliveryDate: "2026-03-06",
      slotId: "mock-slot-1",
      slot: { id: "mock-slot-1", name: "11:00–12:00", startTime: "11:00", endTime: "12:00" },
      city: { id: MOCK_CITY_CHEBARKUL_ID, name: "Чебаркуль" },
      isSubscription: false,
      source: "PWA",
      totalPrice: 870,
      createdAt: "2026-03-05T10:00:00.000Z",
      updatedAt: "2026-03-05T10:00:00.000Z",
      items: [
        { id: "oi-1", dishId: "mock-soup-1", name: "Куриный суп с лапшой и зеленью", category: "SOUP", quantity: 1, price: 250 },
        { id: "oi-2", dishId: "mock-main-1", name: "Мясо по-французски с картофелем", category: "MAIN", quantity: 1, price: 350 },
        { id: "oi-3", dishId: "mock-salad-1", name: "Салат с курицей и соусом песто", category: "SALAD", quantity: 1, price: 270 },
        { id: "oi-4", dishId: "mock-extra-1", name: "Протеиновый батончик", category: "EXTRA", quantity: 1, price: 100 },
      ],
    },
  ],
};

function mockDelay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Simulated latency 200–500 ms for mock mode. */
export function mockLatency(): Promise<void> {
  return mockDelay(randomBetween(200, 500)) as Promise<void>;
}
