# Требования к схеме БД под API-контракт

Чеклист для схемы PostgreSQL в соответствии с `API-CONTRACTS-FRONTEND-EXPECTS.md`. Реальные миграции: `apps/api/prisma/migrations/`.

---

## Сущности (минимально нужные для контракта)

| Таблица | Назначение для API |
|--------|---------------------|
| **City** | GET /public/cities (id, name). Связь: slots, menu_days, orders. |
| **DeliverySlot** | GET /public/slots (cityId, date → capacity, remaining). Поля: cityId, name, startTime, endTime, maxOrdersPerDay (= capacity), priceModifier. remaining = capacity − COUNT(orders по slot_id и date, status ≠ CANCELLED). |
| **Dish** | Справочник (id, name, category, price, weightGrams, …). Используется в MenuDayItem и OrderItem (snapshot при создании заказа). |
| **MenuDay** | Меню на дату в городе. **Уникальность: UNIQUE(city_id, date)** — одно меню на город и дату; слот не входит в ключ, влияет только на доставку и цену. |
| **MenuDayItem** | Позиции меню (menuDayId, dishId, price, position, isAvailable, isStopped, maxQty). Категория из Dish. |
| **Order** | id, **orderNumber** (человекочитаемый №), cityId, deliverySlotId (= slotId), deliveryDate, status, totalPrice, createdAt, **updatedAt** (для optimistic lock). |
| **OrderItem** | orderId, dishId, **nameSnapshot**, **categorySnapshot**, quantity, priceSnapshot — денормализованы для кухни и истории без join. |
| **CustomerProfile** / **User** | Профиль для /me, /me/profile (name, defaultAddress, phone). |
| **IdempotencyKey** | key (UNIQUE), orderId, createdAt. Для POST /public/orders. **TTL хранения ключей: 24–72 часа** (удаление в приложении по createdAt). |

---

## MenuDay: ключ уникальности (зафиксировано)

- **UNIQUE(city_id, date)**. Слот в MenuDay не хранится.
- GET /public/menu?cityId=&slotId=&date= возвращает один и тот же MenuDay по (cityId, date), подставляя в ответ объект slot для выбранного slotId.
- GET /admin/menu-day?cityId=&date= возвращает MenuDay по (cityId, date).

---

## Что нужно уметь считать

### 1. Kitchen plan

- **Вход:** cityId, date, опционально slotId.
- **Источник:** Order (status IN (NEW, CONFIRMED, …), deliveryDate = date) + OrderItem. Агрегация по dishId/name/category, сумма quantity.
- **Индексы:** Order (cityId, deliveryDate, deliverySlotId, status), OrderItem (orderId).

### 2. Slot capacity / remaining

- capacity = DeliverySlot.maxOrdersPerDay.
- remaining = capacity − COUNT(Order WHERE deliverySlotId = slot.id AND deliveryDate = date AND status <> CANCELLED).
- **Атомарность:** при POST /public/orders в одной транзакции блокировка по (slot_id, delivery_date), пересчёт remaining, при remaining &lt; 1 → 409 SLOT_FULL.
- **Индексы:** Order (deliverySlotId, deliveryDate, status).

### 3. Revenue

- SUM(Order.totalPrice) по status IN (NEW, CONFIRMED, DELIVERED), без CANCELLED.
- **Индексы:** Order (cityId, deliveryDate, status).

### 4. Закрытие приёма (ordersClosed / closeAt)

- Источник истины — сервер (правила: 21:00, таймзона, праздники). В ответе GET /public/availability: serverTime, closeAt, ordersClosed.

### 5. Order number

- При создании заказа записывать orderNumber (sequence по городу/году или глобальный). Поле Order.orderNumber (Int?).

### 6. Optimistic lock

- Order.updatedAt. PATCH /admin/orders/:id/status: UPDATE ... WHERE id = ? AND updated_at = expectedUpdatedAt; при 0 rows → 409 ORDER_VERSION_CONFLICT.

### 7. Идемпотентность POST /public/orders

- Таблица **IdempotencyKey**: key UNIQUE, orderId, createdAt.
- При запросе с Idempotency-Key: если key есть — возврат 200 и тот же payload (orderId, orderNumber); иначе создание заказа и запись key → orderId.
- **TTL:** 24–72 часа; приложение периодически удаляет записи с createdAt старше TTL.

---

## Индексы (минимальный набор)

- **Order:**  
  - (cityId, deliveryDate, deliverySlotId, status)  
  - (deliverySlotId, deliveryDate, status)  
  - (createdAt DESC)  
- **OrderItem:** (orderId)  
- **MenuDay:** UNIQUE(cityId, date), index (cityId), index (date).  
- **IdempotencyKey:** UNIQUE(key), index(orderId), index(createdAt).

Реализация в миграции: `apps/api/prisma/migrations/20260316000000_order_number_idempotency_indexes/migration.sql` (добавляет orderNumber, IdempotencyKey, перечисленные индексы для Order).

---

## Миграции (список по контракту)

Используются существующие таблицы: City, DeliverySlot, Dish, MenuDay, MenuDayItem, Order, OrderItem, User, CustomerProfile, AuthCode, BoxPricing, Menu, MenuItem и др.

Дополнительно введено миграцией `20260316000000_order_number_idempotency_indexes`:

- **Order.orderNumber** (Int, nullable).
- **IdempotencyKey** (id, key, orderId, createdAt).
- Индексы: Order(cityId, deliveryDate, deliverySlotId, status), Order(deliverySlotId, deliveryDate, status), Order(createdAt DESC).

Схема закрывает эндпоинты контракта: cities, slots, availability, menu, orders (с идемпотентностью и orderNumber), admin/orders (с updatedAt и optimistic lock), kitchen plan, slot remaining, revenue.
