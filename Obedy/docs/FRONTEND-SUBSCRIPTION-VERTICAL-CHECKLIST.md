# Чеклист фронта: вертикаль подписок (без оплаты, dev-активация)

Минимальная вертикаль: подписка → автосборка обеда → «Изменить мой обед» → оформление с учётом подписки. Без расползания проекта.

---

## Минимальный контракт для 3 эндпоинтов

Чтобы фронт не «догадывался», поля зафиксированы в типах и ниже.

### GET /me/subscription

- **Обязательно:** `isActive: boolean`.
- **Если активна** (isActive === true):
  - `goal: "SLIM" | "BALANCE" | "POWER"`
  - `calorieTarget: number`
  - `remainingDays: number`
  - `freeDelivery: boolean`
  - `prioritySlots: boolean`
  - `updatedAt: string` (ISO 8601, для консистентности/кэша)

Типы и маппер: `lib/contracts/subscription.ts` — `SubscriptionResponseRaw`, `SubscriptionUI`, `mapSubscriptionResponseToUI`.

---

### POST /me/subscription/activate

- **Тело:** `{ goal, calorieTarget, daysCount }` (без сложной витрины планов; при необходимости позже можно добавить `planId`).
- **Ответ:** `{ ok: true }` + желательно обновлённая подписка, чтобы UI не делал лишний fetch:
  - `{ ok: true, subscription: SubscriptionResponseRaw }`

Типы: `ActivateSubscriptionBody`, `ActivateSubscriptionResponseRaw`. После activate использовать `response.subscription` для обновления UI или вызвать refetch.

---

### POST /me/auto-lunch/preview

- **Тело:** `{ date, cityId, slotId?, goal?, calorieTarget? }`.  
  `goal` и `calorieTarget` можно брать с активной подписки на сервере; на старте допустимо передавать в теле — главное единообразно.
- **Ответ:**
  - `items: [{ dishId, name, category: "SOUP"|"MAIN"|"SALAD", quantity: 1 }]`
  - `nutrition: { calories: number }` (БЖУ — позже)
  - `meta?: { generatedAt, strategy }` (опционально, для дебага)

Типы: `AutoLunchPreviewBody`, `AutoLunchPreviewResponseRaw`, `AutoLunchPreviewUI`, `mapAutoLunchPreviewToUI`.

---

## Правила «цены 0 ₽»

Цены 0 через фронт по `GET /me/subscription`. Два обязательных правила:

1. **Базовая цена блюда сохраняется** — нужна для аналитики, «показать выгоду» и на случай неактивной подписки. Не перезаписывать `price` из меню.
2. В UI используем:
   - `displayPrice = subscription?.isActive ? 0 : price`
   - при этом **заказ должен явно помечаться как подписной**: в теле POST /public/orders передавать опциональное поле (например `paidBy: "SUBSCRIPTION"`). Сервер остаётся арбитром и выставляет `totalPrice: 0`.

---

## «Изменить мой обед» — UX и хранение draft

Кнопка **«Изменить мой обед»** должна:

1. Открыть `/menu`.
2. **Проставить выбранные суп / горячее / салат** в LunchBoxBuilder (как уже выбранные).
3. Корзина обновляется автоматически (из draft).

**Где хранить draft:**

- **sessionStorage**, ключи зафиксированы:
  - `AUTO_LUNCH_DRAFT_DATE` — дата (YYYY-MM-DD), на которую собран обед.
  - `AUTO_LUNCH_DRAFT_ITEMS` — JSON массив `{ dishId, name, category, quantity }[]`.
- **Правило:** если дата изменилась (например пользователь открыл меню на другую дату) — **дропаем draft** (очищаем ключи и не применяем к корзине).

Реализация: при клике «Изменить» сохранить в sessionStorage дату + items; на `/menu` при загрузке прочитать, сравнить дату с текущей датой меню; при совпадении применить items к корзине один раз и очистить ключи.

---

## Политика автосборки (на бэке, зафиксировать в доках)

MVP стратегия, чтобы не давить на кухню и не вводить персональные блюда:

- Всегда **1 суп + 1 горячее + 1 салат**.
- Выбираем комбинацию **«ближе к calorieTarget»**.
- Если несколько комбинаций равны — можно позже добавить: «которую пользователь не получал в последние N заказов».

Минимум блюд в меню для комфортного автоподбора: **3 супа, 3 горячих, 3 салата, 1–2 extras**.

---

## Списывание дней подписки (серверное правило)

Закрепить в доках/бэке одно правило:

- День подписки списывается при **успешном создании заказа** (или при переходе в CONFIRMED — выбрать один вариант и не менять).
- **При CANCELLED:** в MVP день **не возвращается**, чтобы не плодить крайние случаи. Опционально позже: возврат только если отмена до cutoff.

Иначе неизбежны вопросы «почему минус день».

---

## Порядок внедрения (не расползаться)

1. ✅ **GET /public/availability** на бэке + прогон curl (закрытие).
2. ✅ **3 subscription endpoints** на бэке (без оплаты, activate по body).
3. ✅ **Фронт по чеклисту:** contracts → api → publicApi → hook → /subscription → /menu → /checkout.
4. ✅ **Только потом** «priority slots» (не блокировать релиз подписки).

---

## 1. API-слой и контракты

### 1.1 Контракты (готовый файл)

- [x] **`lib/contracts/subscription.ts`** — создан: `SubscriptionUI`, `SubscriptionResponseRaw`, `AutoLunchPreviewUI`, `AutoLunchPreviewResponseRaw`, `ActivateSubscriptionBody`, `AutoLunchPreviewBody`, `mapSubscriptionResponseToUI`, `mapAutoLunchPreviewToUI`.

### 1.2 `lib/api/public.ts` (или `api/subscription.ts`)

- [ ] **getSubscriptionRaw()** — `GET /me/subscription`, auth: customer. Возврат: `SubscriptionResponseRaw`.
- [ ] **activateSubscriptionRaw(body: ActivateSubscriptionBody)** — `POST /me/subscription/activate`, body: `{ goal, calorieTarget, daysCount }`. Ответ: `ActivateSubscriptionResponseRaw`.
- [ ] **getAutoLunchPreviewRaw(body: AutoLunchPreviewBody)** — `POST /me/auto-lunch/preview`, body: `{ date, cityId, slotId?, goal?, calorieTarget? }`. Возврат: `AutoLunchPreviewResponseRaw`.

### 1.3 `lib/publicApi.ts`

- [ ] Экспорт: **getSubscription()**, **activateSubscription(body)**, **getAutoLunchPreview(body)** (возвращают UI-типы через мапперы).
- [ ] При `USE_MOCK`: мок подписки и мок preview (фиксированный набор items по категориям).

---

## 2. Состояние подписки

- Состояние подписки — **только с сервера** (GET /me/subscription). Не дублировать в localStorage как источник истины.
- После **activate** — использовать `response.subscription` для обновления UI или вызвать refetch.

---

## 3. Экран `/subscription`

- [ ] Ветка «нет подписки»: форма goal + calorieTarget + daysCount → activate.
- [ ] Ветка «есть подписка»: карточка «Ваша подписка» (goal, калории, remainingDays, freeDelivery, prioritySlots) + при желании превью + кнопка «Изменить мой обед».

---

## 4. Превью и «Изменить мой обед»

- [ ] Запрос preview при открытии `/menu` (если подписка активна) и/или на `/subscription`.
- [ ] Кнопка «Изменить»: сохранить в **sessionStorage** под ключами **`AUTO_LUNCH_DRAFT_DATE`** и **`AUTO_LUNCH_DRAFT_ITEMS`**, переход на `/menu`. На `/menu` при загрузке: если ключи есть и дата совпадает с датой меню — применить items к корзине и очистить ключи; если дата не совпадает — дропнуть draft (очистить ключи, не применять).

---

## 5. Интеграция в `/menu` и `/checkout`

- [ ] На `/menu`: карточка «Ваш обед на завтра (автоподбор)» + «Изменить» при активной подписке и наличии preview.
- [ ] На `/checkout`: при активной подписке — отображение «Оплачено подпиской» / 0 ₽; в body POST /public/orders — опционально `paidBy: "SUBSCRIPTION"`.

---

## 6. Приоритетные слоты (после релиза подписки)

- Позже: в контракте слотов `remainingPriority` / `capacityPriority` или `requiresSubscription`. Фронт пока не трогать.

---

После реализации этой вертикали можно добавлять: оплату подписки, награды (стрик, 3/7 дней), расширенный preview. Правило: сервер — арбитр по подписке, остаткам и ценам; фронт только отображает и передаёт контекст в POST /public/orders.
