# Контракты API: исполняемая спецификация (API ↔ БД ↔ фронт)

Единый стандарт для интеграции. Для каждого эндпоинта: назначение, query/body, response, ошибки (HTTP → code), семантика. **Сервер — единственный арбитр**; `domainConfig.ts` на фронте — только подсказки/валидация UX.

---

## 0. Единый стандарт ошибок

### Формат тела ошибки

**Все ответы с HTTP status не 2xx** (включая 401 и 403) возвращают JSON:

```json
{
  "code": "ORDERS_CLOSED",
  "message": "Заказы на завтра закрыты"
}
```

- `code` — строковый enum (см. таблицу ниже).
- `message` — человекочитаемый текст (рекомендуется русский для UI).

### Соответствие HTTP status → code

| HTTP status | code | Когда использовать |
|-------------|------|---------------------|
| 400 | `ORDERS_CLOSED` | Приём заказов закрыт (по правилам сервера). |
| 400 | `MIN_ORDER_NOT_REACHED` | Сумма заказа ниже минимальной. |
| 400 | `VALIDATION_ERROR` | Ошибка валидации тела/query. |
| 401 | `UNAUTHORIZED` | Нет или неверный токен. |
| 403 | `FORBIDDEN` | Нет прав на действие. |
| 404 | `NOT_FOUND` | Ресурс не найден (меню, слот, заказ и т.д.). |
| 404 | `MENU_NOT_PUBLISHED` | Меню на дату не опубликовано (частный случай NOT_FOUND). |
| 409 | `SLOT_FULL` | Слот заполнен, нельзя создать заказ. |
| 409 | `ORDER_VERSION_CONFLICT` | Optimistic lock: заказ обновлён другим админом. |
| 500 | `INTERNAL_ERROR` | Внутренняя ошибка сервера. |

**Важно:** везде в контракте и на бэкенде используется один код для минимальной суммы заказа — **`MIN_ORDER_NOT_REACHED`** (не `MIN_ORDER_NOT_MET`).

### Must-have коды (где показывать в UI)

| code | Где в UI |
|------|----------|
| `ORDERS_CLOSED` | Меню/чек-аут: «Заказы на завтра закрыты», дизейбл кнопки оформления. |
| `SLOT_FULL` | Чек-аут: слот заполнен, выбрать другой. |
| `MIN_ORDER_NOT_REACHED` | Чек-аут: минимальная сумма заказа не достигнута. |
| `UNAUTHORIZED` | Редирект на /auth, «Войдите». |
| `FORBIDDEN` | Сообщение «Нет доступа». |
| `NOT_FOUND` / `MENU_NOT_PUBLISHED` | «Не найдено» / «Меню на выбранную дату не опубликовано». |
| `VALIDATION_ERROR` | Подсветка полей, сообщение из `message`. |
| `ORDER_VERSION_CONFLICT` | Админ: «Обновлено другим админом», перезагрузка списка. |
| `INTERNAL_ERROR` | «Ошибка сервера. Попробуйте позже.» |

### Даты и время

- **Даты:** `YYYY-MM-DD` (ISO date).
- **Время (сервер, закрытие):** ISO 8601 с таймзоной, например `2026-03-05T21:00:00+03:00`.
- **Время слота:** строки `"12:00"`, `"15:00"` (локальное время).

---

## 1. Закрытие заказов: serverTime / closeAt / ordersClosed

**Фиксированное решение:** отдельный эндпоинт **GET /public/availability** (не в теле GET /public/menu), чтобы фронт один раз запрашивал «доступность» по дате и не гадал.

### GET /public/availability?cityId=&slotId=&date=

- **Назначение:** таймер до закрытия приёма и флаг «заказы закрыты». Вызывается с теми же параметрами, что и выбор меню/слота.
- **Query:** `cityId` (обязательно), `slotId` (обязательно), `date` (обязательно, YYYY-MM-DD).

**Response 200:**

```json
{
  "date": "2026-03-06",
  "serverTime": "2026-03-05T18:00:00+03:00",
  "closeAt": "2026-03-05T21:00:00+03:00",
  "ordersClosed": false
}
```

| Поле | Тип | Описание |
|------|-----|----------|
| `serverTime` | string | Текущее время сервера, ISO 8601 с таймзоной. Для таймера на клиенте. |
| `closeAt` | string | Момент закрытия приёма заказов на выбранную дату, ISO 8601 с таймзоной. |
| `ordersClosed` | boolean | Приём закрыт по **серверным** правилам (не по фронтовому ORDER_CLOSE_HOUR). Может учитывать город, слот, праздники. |

**Возможные коды ошибок:** `NOT_FOUND` (город/слот не найден), `INTERNAL_ERROR`.

Фронт: при запросе меню или перед чекаутом может вызвать availability и показывать таймер до `closeAt` по `serverTime`; при `ordersClosed === true` — подпись «Заказы на завтра закрыты» и дизейбл оформления.

---

## 2. Public API

### GET /public/cities

**A)** Public. Экраны: `/menu`, `/checkout`.  
**B)** Query: нет.  
**C)** 200: `{ cities: { id: string; name: string }[] }`.  
**D) Возможные code:** `INTERNAL_ERROR`.  
**E)** Источник истины — сервер.

---

### GET /public/slots?cityId=&date=

**A)** Public. Экраны: `/menu`, `/checkout`.  
**B)** Query: `cityId` (обязательно), `date` (опционально, YYYY-MM-DD).

**C) Response 200**

Используются **только** поля `capacity` и `remaining`. Поле `remainingCapacity` не используется — либо не отдавать, либо считать устаревшим алиасом; канонические имена — `capacity` и `remaining`.

```ts
{
  slots: {
    id: string;
    name: string;
    startTime: string | null;   // "12:00"
    endTime: string | null;     // "15:00"
    capacity: number;           // макс. заказов на слот в день (maxOrdersPerDay)
    remaining: number;          // сколько осталось мест
    priceModifier?: number;
    incentiveType?: string | null;
    incentiveLabel?: string | null;
  }[]
}
```

**D) Возможные code:** `NOT_FOUND`, `VALIDATION_ERROR`, `INTERNAL_ERROR`. При `remaining === 0` UI дизейблит слот.

**E) Семантика**

- **Расчёт remaining:** заказы с `delivery_date = date` и `slot_id = slot.id`, у которых **статус не CANCELLED**, уменьшают остаток. То есть в remaining входят заказы со статусами: NEW, CONFIRMED, DELIVERED (и при наличии COOKING, READY, DELIVERING — тоже).
- **Атомарность при POST /public/orders:** в одной транзакции сервер должен:
  - заблокировать «ячейку» по `(slot_id, delivery_date)` (например, SELECT FOR UPDATE или advisory lock);
  - пересчитать remaining для этого слота на дату;
  - если remaining &lt; 1 — вернуть 409 `SLOT_FULL`;
  - иначе создать заказ и (при необходимости) обновить счётчик/кэш.
Без блокировки возможны гонки при одновременных заказах.

---

### GET /public/menu?cityId=&slotId=&date=

**A)** Public. Экраны: `/menu`.  
**B)** Query: `cityId`, `slotId`, `date` (YYYY-MM-DD) — все обязательны.  
**C)** 200: см. ниже (без полей закрытия — они в GET /public/availability).

```ts
{
  date: string;
  city: { id: string; name: string };
  slot: { id: string; name: string; startTime?: string | null; endTime?: string | null; cutoffTime?: string | null };
  boxPricing: { price: number } | null;
  categories: { SOUP: RawDish[]; MAIN: RawDish[]; SALAD: RawDish[]; EXTRA: RawDish[] };
}

interface RawDish {
  id: string; name: string; category: "SOUP" | "MAIN" | "SALAD" | "EXTRA"; price: number;
  weightGrams?: number; description?: string | null; imageUrl?: string | null; photoUrl?: string | null;
  isAvailable?: boolean; isStopped?: boolean; calories?: number | null; lineType?: string;
}
```

**D) Возможные code:** `NOT_FOUND`, `MENU_NOT_PUBLISHED`, `INTERNAL_ERROR`.  
**E)** Источник истины — сервер. Таймер/закрытие — из GET /public/availability.

---

### POST /public/orders

**A)** Public. Экраны: `/checkout`.  
**B) Headers:** `Idempotency-Key` (рекомендуется обязательным) — уникальная строка на одно «нажатие» (UUID или clientId+timestamp).

**C) Body**

```ts
{
  cityId: string; slotId: string; deliveryDate: string;  // YYYY-MM-DD
  customerName: string; phone: string; address: string; comment?: string;
  items: { dishId: string; qty: number }[];
  applyBoxPricing?: boolean; companyId?: string; companySlug?: string;
}
```

**D) Response 200**

```ts
{
  ok: true;
  orderId: string;
  orderNumber?: number;   // для отображения «Заказ №1042»
  currentStreak?: number;
}
```

**E) Ошибки (HTTP → code)**

| HTTP | code | Где в UI |
|------|------|----------|
| 400 | `ORDERS_CLOSED` | «Заказы на завтра закрыты» |
| 400 | `MIN_ORDER_NOT_REACHED` | «Минимальная сумма заказа — X ₽» |
| 400 | `VALIDATION_ERROR` | Подсветка полей |
| 401 | `UNAUTHORIZED` | Редирект на /auth |
| 404 | `NOT_FOUND` | Меню/слот не найден |
| 409 | `SLOT_FULL` | «Слот заполнен, выберите другой» |

**F) Идемпотентность**

- Заголовок **Idempotency-Key**: клиент отправляет один раз на одно нажатие.
- **Если ключ уже был:** сервер возвращает **200** и **тот же payload**, что и при первом создании (тот же `orderId`, `orderNumber` и т.д.). Повторный запрос не создаёт второй заказ.
- **Если ключ новый:** создаётся заказ, связь key → order_id сохраняется.
- **TTL хранения ключей:** 24–72 часа (реализация на бэке). После TTL ключ можно забыть.

Сервер обязан резать создание после закрытия приёма и возвращать `ORDERS_CLOSED`; атомарная проверка remaining — см. раздел про слоты.

---

### POST /auth/request-code

**A)** Public. Экраны: `/auth`.  
**B)** Body: `{ phone: string }`.  
**C)** 200 (тело любое или `{ ok: true }`).  
**D) Возможные code:** `VALIDATION_ERROR`, `INTERNAL_ERROR`.  
**E)** Источник истины — сервер.

---

### POST /auth/verify-code

**A)** Public. Экраны: `/auth`.  
**B)** Body: `{ phone: string; code: string }`.  
**C)** 200: `{ token: string; user: { id: string; role: string } }`.  
**D) Возможные code:** 401 `UNAUTHORIZED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.  
**E)** Токен для заголовка запросов /me, /me/orders.

---

### GET /me

**A)** Customer (Bearer). Экраны: `/profile`, `/checkout`.  
**B)** Query: нет.  
**C)** 200: `{ ok: boolean; user: { id, role, phone? }; profile?: { name?, defaultAddress?, ordersCount?, totalSpent? }; profileComplete?: boolean; company?: unknown }`.  
**D) Возможные code:** 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, `INTERNAL_ERROR`.  
**E)** Источник истины — сервер.

---

### GET /me/orders

**A)** Customer (Bearer). Экраны: `/orders`.  
**B)** Query: нет.  
**C)** 200: `{ orders: Order[] }`. **Финальная форма Order** (общая для admin и me/orders):

```ts
interface Order {
  id: string;
  orderNumber: number;        // человекопонятный номер, «Заказ №1042»
  cityId: string;
  slotId: string;
  deliveryDate: string;       // YYYY-MM-DD
  status: OrderStatus;
  createdAt: string;           // ISO 8601
  updatedAt: string;           // ISO 8601
  totalPrice: number;
  slot?: { id: string; name: string; startTime?: string; endTime?: string };
  city?: { id: string; name: string };
  items: OrderItem[];
  address?: string;
  comment?: string | null;
}

interface OrderItem {
  dishId: string;
  name: string;                // денормализовано (не join в UI)
  category: string;            // денормализовано
  quantity: number;
  price?: number;
}

type OrderStatus = "NEW" | "CONFIRMED" | "COOKING" | "READY" | "DELIVERING" | "DELIVERED" | "CANCELLED";
```

**D) Возможные code:** 401 `UNAUTHORIZED`, `INTERNAL_ERROR`.  
**E)** Сортировка по `createdAt DESC`. В `items` поля `name` и `category` обязательны и хранятся в БД при создании заказа (денормализация).

---

### POST /me/orders/:orderId/repeat

**A)** Customer. Экраны: `/orders`.  
**B)** Body: `{ cityId: string; slotId: string; deliveryDate: string; applyBoxPricing?: boolean }`.  
**C)** 200: `{ ok: true; result: "DRAFT" | "PARTIAL"; draft: { ... }; diff?: ...; pricingPreview?: ...; warnings: { code, message }[] }`.  
**D) Возможные code:** 401 `UNAUTHORIZED`, 404 `NOT_FOUND`, `INTERNAL_ERROR`.  
**E)** Источник истины — сервер.

---

### PATCH /me/profile

**A)** Customer. Экраны: `/profile`.  
**B)** Body: `{ name?: string; defaultAddress?: string }`.  
**C)** 200: `{ ok: boolean }`.  
**D) Возможные code:** 401 `UNAUTHORIZED`, 400 `VALIDATION_ERROR`, `INTERNAL_ERROR`.

---

### POST /public/subscription-lead

**A)** Public. Экраны: `/subscription`.  
**B)** Body: `{ name: string; phone: string; consent: true }`.  
**C)** 200: `{ ok: boolean }`.  
**D) Возможные code:** `VALIDATION_ERROR`, `INTERNAL_ERROR`.

---

### POST /auth/dev-bypass

Только для разработки; в проде отключить.  
**A)** Public. Экраны: `/admin/login` (dev).  
**B)** Body: пусто или `{}`.  
**C)** 200: `{ token: string; user: { role: string } }`.  
**D) Возможные code:** 403/404 в проде.

---

## 3. Admin API

### GET /admin/orders?cityId=&slotId=&date=

**A)** Admin. Экраны: `/admin/orders`, `/admin/kitchen`, `/admin/dashboard`.  
**B)** Query: `cityId`, `slotId`, `date` (YYYY-MM-DD) — все обязательны.  
**C)** 200: `{ ok: boolean; orders: AdminOrder[] }`.  

**Финальная форма AdminOrder** (как Order выше + поля админки). Обязательно наличие **updatedAt** для optimistic lock:

```ts
interface AdminOrder {
  id: string;
  orderNumber: number;
  cityId: string;
  slotId: string;
  deliveryDate: string;
  status: OrderStatusBoard;    // см. раздел «Статусы»
  createdAt: string;
  updatedAt: string;          // обязательно для PATCH с expectedUpdatedAt
  customerName?: string;
  phone?: string;
  address?: string;
  comment?: string | null;
  totalPrice?: number;
  items: { id?: string; dishId: string; name: string; category: string; quantity: number; price?: number }[];
}

type OrderStatusBoard = "NEW" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
```

**D) Возможные code:** 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, `INTERNAL_ERROR`.  
**E)** Сортировка по `createdAt DESC`. В items — name и category денормализованы.

---

### PATCH /admin/orders/:orderId/status

**A)** Admin. Экраны: `/admin/orders`.  
**B) Body**

```ts
{
  status: "NEW" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
  expectedUpdatedAt: string;   // ISO 8601 — значение updatedAt из последнего GET списка
}
```

**C)** 200: тело любое (фронт перезапрашивает список).  
**D) Ошибки**

| HTTP | code | Где в UI |
|------|------|----------|
| 400 | `VALIDATION_ERROR` | Неверный статус и т.д. |
| 401 | `UNAUTHORIZED` | Редирект на /admin/login |
| 403 | `FORBIDDEN` | Нет доступа |
| 404 | `NOT_FOUND` | Заказ не найден |
| 409 | `ORDER_VERSION_CONFLICT` | «Обновлено другим админом», перезагрузить список |

**E) Optimistic lock (формально)**

- Клиент **всегда** отправляет `expectedUpdatedAt` (значение `updatedAt` из последнего GET /admin/orders).
- Сервер выполняет обновление **только если** текущий `updated_at` заказа совпадает с `expectedUpdatedAt` (например, `UPDATE ... SET status = $1, updated_at = NOW() WHERE id = $2 AND updated_at = $3`).
- Если условие не выполнено (affected rows = 0) — ответ **409** с кодом **ORDER_VERSION_CONFLICT**.
- В ответе GET /admin/orders **всегда** должен быть **updatedAt**, иначе блокировка невозможна.

---

### GET /admin/kitchen/load?cityId=&date=

**A)** Admin. Экраны: `/admin/dashboard`.  
**B)** Query: `cityId`, `date` (YYYY-MM-DD).  
**C)** 200: `{ ok: boolean; slots: { slotId: string; slotName: string; startTime: string | null; endTime: string | null; ordersCount: number }[] }`.  
**D) Возможные code:** 401, 403, `INTERNAL_ERROR`.

---

### GET /admin/menu-day?cityId=&date=

**A)** Admin. Экраны: `/admin/menu-day`.  
**B)** Query: `cityId`, `date` (YYYY-MM-DD).  
**C)** 200: `{ ok: boolean; menuDay?: { id: string; cityId: string; date: string; byCategory: { SOUP: MenuDayItem[]; MAIN: MenuDayItem[]; SALAD: MenuDayItem[]; EXTRA: MenuDayItem[] } } }`.  
**D) Возможные code:** 401, 403, 404, `INTERNAL_ERROR`.  
**E)** См. раздел «MenuDay: ключ уникальности» ниже.

---

### PATCH /admin/menu-day/items/:itemId

**A)** Admin. Экраны: `/admin/menu-day`.  
**B)** Body: `{ price?: number; position?: number; isAvailable?: boolean; isStopped?: boolean }`.  
**C)** 200: `{ ok: boolean }`.  
**D) Возможные code:** 400 `VALIDATION_ERROR`, 401, 403, 404, `INTERNAL_ERROR`.

---

### POST /admin/menu-day/items

**A)** Admin. Экраны: `/admin/menu-day`.  
**B)** Body: `{ menuDayId: string; dishId: string; price: number; position: number }`.  
**C)** 200: `{ ok: boolean; item: MenuDayItem }`.  
**D) Возможные code:** 400, 401, 403, 404, `INTERNAL_ERROR`.

---

### DELETE /admin/menu-day/items/:itemId

**A)** Admin. Экраны: `/admin/menu-day`.  
**B)** Body: нет.  
**C)** 200 или 204.  
**D) Возможные code:** 401, 403, 404, `INTERNAL_ERROR`.

---

### GET /admin/slots

**A)** Admin. Экраны: `/admin/slots`.  
**B)** Query: нет.  
**C)** 200: `{ ok: boolean; slots: Slot[] }` (id, cityId, name, startTime, endTime, maxOrdersPerDay, priceModifier и т.д.).  
**D) Возможные code:** 401, 403, `INTERNAL_ERROR`.

---

## 4. Статусы заказов: операционные vs доска

- **В БД/бэкенде** могут храниться расширенные статусы: NEW, CONFIRMED, COOKING, READY, DELIVERING, DELIVERED, CANCELLED.
- **В ответах API для админ-доски** (GET /admin/orders, PATCH status) используются только: **NEW | CONFIRMED | DELIVERED | CANCELLED**. Промежуточные (COOKING, READY, DELIVERING) при отдаче маппятся в **CONFIRMED**, чтобы доска не разъезжалась.
- **В ответах для клиента** (GET /me/orders) можно отдавать полный набор статусов; фронт должен обрабатывать любой пришедший статус (отображать или маппить в известный).
- Итог: фронт не получает неожиданный код статуса без обработки — либо бэк отдаёт только четыре статуса на доску, либо фронт маппит расширенные на эти четыре.

---

## 5. MenuDay: ключ уникальности

**Зафиксировано:** в БД MenuDay уникален по **UNIQUE(city_id, date)**. Меню **одно на город и дату**; слот не входит в ключ.

- Публичный **GET /public/menu?cityId=&slotId=&date=** возвращает этот же MenuDay (по cityId + date), подставляя в ответ объект **slot** для выбранного `slotId` (время, название, boxPricing при необходимости). Содержимое блюд не зависит от слота; слот влияет только на доставку и цену (priceModifier).
- Админский **GET /admin/menu-day?cityId=&date=** возвращает MenuDay по (cityId, date) без slotId.

Так устраняется неоднозначность «почему меню не то»: контент меню один на день в городе, слот — только выбор времени доставки и модификатора.

---

## 6. Порядок внедрения на бэке

1. Public: cities → slots (capacity, remaining) → availability → menu(day).  
2. POST /public/orders с атомарным remaining, закрытием приёма, **MIN_ORDER_NOT_REACHED**, Idempotency-Key.  
3. Auth + GET /me + GET /me/orders (форма Order с orderNumber, cityId, slotId, createdAt, updatedAt, items с name/category).  
4. Admin: GET /admin/orders (с updatedAt) + PATCH status с expectedUpdatedAt и 409 ORDER_VERSION_CONFLICT.  
5. Kitchen: GET /admin/orders или GET /admin/kitchen/load.  
6. Admin: menu-day editor (UNIQUE(city_id, date)).  
7. Admin: slot management (capacity).  
8. Analytics.

---

## 7. Пруф интеграции

### Как поднять локально

- **API:** из корня репо: `npm run dev:api` (или `cd apps/api && npm run dev`). Нужен `.env` с `DATABASE_URL`, `JWT_SECRET`, и т.д. (см. `docs/QA2-RELEASE-CANDIDATE.md`). Порт по умолчанию: 4000.
- **Web:** `npm run dev:web` (порт 3005). В `apps/web/.env.local`: `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`, `NEXT_PUBLIC_USE_MOCK=false` для проверки с реальным API.
- **БД:** PostgreSQL, миграции: `cd apps/api && npx prisma migrate deploy` (или `prisma migrate dev`). При необходимости: `npm run seed`.

### Примеры curl (пруф эндпоинтов)

Базовый URL: `BASE=http://localhost:4000` (или ваш API).

**1) GET /public/cities**

```bash
curl -s "$BASE/public/cities" | jq .
```

Ожидание: `{ "cities": [ { "id": "...", "name": "..." } ] }`.

**2) GET /public/slots (с датой)**

```bash
CITY_ID="<id из cities>"
DATE="2026-03-06"
curl -s "$BASE/public/slots?cityId=$CITY_ID&date=$DATE" | jq .
```

Ожидание: `slots[]` с полями `id`, `name`, `startTime`, `endTime`, `capacity`, `remaining`.

**3) GET /public/availability**

```bash
SLOT_ID="<id из slots>"
curl -s "$BASE/public/availability?cityId=$CITY_ID&slotId=$SLOT_ID&date=$DATE" | jq .
```

Ожидание: `serverTime`, `closeAt`, `ordersClosed`.

**4) GET /public/menu**

```bash
curl -s "$BASE/public/menu?cityId=$CITY_ID&slotId=$SLOT_ID&date=$DATE" | jq .
```

Ожидание: `date`, `city`, `slot`, `boxPricing`, `categories`.

**5) POST /public/orders (первый вызов)**

```bash
KEY=$(uuidgen)   # или date + random
curl -s -X POST "$BASE/public/orders" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $KEY" \
  -d '{
    "cityId": "'"$CITY_ID"'",
    "slotId": "'"$SLOT_ID"'",
    "deliveryDate": "'"$DATE"'",
    "customerName": "Тест",
    "phone": "+79001234567",
    "address": "ул. Тестовая, 1",
    "items": [{"dishId": "<dish_id>", "qty": 1}]
  }' | jq .
```

Ожидание: 200, `orderId`, `orderNumber` (если есть).

**6) Повтор с тем же Idempotency-Key**

Тот же curl с тем же `Idempotency-Key: $KEY`. Ожидание: 200 и **тот же** `orderId`/`orderNumber` (без второго заказа).

**7) GET /admin/orders (нужен admin token)**

```bash
ADMIN_TOKEN="<токен из POST /auth/dev-bypass или логина>"
curl -s "$BASE/admin/orders?cityId=$CITY_ID&slotId=$SLOT_ID&date=$DATE" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq .
```

Ожидание: `orders[]`, у каждого есть `updatedAt`.

**8) PATCH /admin/orders/:id/status с expectedUpdatedAt**

```bash
ORDER_ID="<id заказа>"
UPDATED_AT="<значение updatedAt из GET /admin/orders>"
curl -s -X PATCH "$BASE/admin/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status": "CONFIRMED", "expectedUpdatedAt": "'"$UPDATED_AT"'"}' | jq .
```

Ожидание: 200. Если отправить старый `expectedUpdatedAt` (после того как другой админ уже обновил) — 409 с `code: "ORDER_VERSION_CONFLICT"`.

---

## 8. Подписки и автосборка (следующая вертикаль)

Минимальный контракт для вертикали «подписка + автосборка + „Изменить мой обед“» (без оплаты, активация dev/админом). Типы и мапперы: `apps/web/lib/contracts/subscription.ts`.

### GET /me/subscription

- `isActive: boolean`. При активной подписке: `goal` (SLIM \| BALANCE \| POWER), `calorieTarget`, `remainingDays`, `freeDelivery`, `prioritySlots`, `updatedAt` (ISO 8601).

### POST /me/subscription/activate

- Тело: `{ goal, calorieTarget, daysCount }`.
- Ответ: `{ ok: true, subscription?: SubscriptionResponseRaw }` — желательно вернуть обновлённую подписку, чтобы UI не делал лишний fetch.

### POST /me/auto-lunch/preview

- Тело: `{ date, cityId, slotId?, goal?, calorieTarget? }`.
- Ответ: `items: [{ dishId, name, category: "SOUP"|"MAIN"|"SALAD", quantity }]`, `nutrition: { calories }`, `meta?: { generatedAt, strategy }`.

Создание заказа — по-прежнему **POST /public/orders** (опционально `paidBy: "SUBSCRIPTION"`; сервер выставляет `totalPrice: 0` и уменьшает `remainingDays`).

**Списывание дней:** день списывается при успешном создании заказа (или при CONFIRMED — одно правило на бэке). При CANCELLED в MVP день не возвращается.

**Чеклист фронта, правила «цены 0», draft-ключи, порядок внедрения:** см. `docs/FRONTEND-SUBSCRIPTION-VERTICAL-CHECKLIST.md`.

---

После внедрения по этому контракту проект будет интегрируемым стандартом API ↔ БД ↔ фронт с едиными ошибками, однозначными форматами и пруфом через curl.
