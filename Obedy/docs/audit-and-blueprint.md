# Аудит проекта и Blueprint

---

# ЧАСТЬ 1. Полный структурированный аудит

## 1. Общая идея проекта

**Какую проблему решает:** Доставка готовых обедов по предзаказу (на день/на завтра) с контролем объёмов, кухни и доставки. Клиент выбирает блюда, слот доставки и адрес; кухня видит объёмы; менеджер управляет меню, стоп-листом и заморозкой приёма заказов.

**Для кого:** (1) Конечные клиенты (физлица) — PWA и VK; (2) Офисы/компании (B2B) — корпоративные заказы, биллинг SELF_PAY / COMPANY_PAY / MIXED; (3) Админы и кухня — заказы, кухонная доска, слоты, промо, пуш-шаблоны; (4) Автоматизация (n8n) — экспорт в Sheets, рассылки по сегментам, посты в VK.

**Основные функции:** Каталог блюд по дням и слотам; корзина и оформление заказа; авторизация по SMS (и dev-bypass по телефону 0); повтор заказа; рейтинг заказа; онбординг и предпочтения; компании и бонусный ledger; кухонная доска (заказано/приготовлено/осталось); заморозка слотов (ProductionRun); лимиты мест (до 21:00 + 10 доп.); промо-баннеры; пуш-шаблоны и сегменты; поставщики и рекомендации закупок; экспорт заказов/маркетинга/закупок; интеграции VK (сессии, входящие), EventLog outbox, n8n workflow (меню в VK, пуши, экспорт в Sheets).

---

## 2. Архитектура системы

| Слой | Технология | Описание |
|------|------------|----------|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind, SWR | PWA на порту 3005; страницы: главная, меню, чекаут, успех, заказы, подписка (заглушки), админка (заказы, кухня, слоты, меню дня, промо, продакшн, загрузка кухни, пуш-шаблоны, клиенты, компании, события, аналитика, блюда). Mock-режим через NEXT_PUBLIC_USE_MOCK. |
| **Backend** | Node.js, Express 4, TypeScript, ts-node-dev | API на порту 4000; модульная структура (auth, public, me, admin/*, automation, exports, integrations); Zod-валидация; централизованный errorHandler. |
| **База данных** | PostgreSQL, Prisma ORM | Одна БД; миграции в apps/api/prisma/migrations; сид создаёт город, слоты, блюда, MenuDay/MenuDayItem, промо, пуш-шаблоны, админа. |
| **API** | REST | Префиксы: /auth, /public, /me, /admin/*, /automation, /exports, /integrations. Авторизация: JWT (cookie/header), requireAuth + requireRole; интеграции: X-Integration-Token. |
| **Интеграции** | n8n, VK, Google Sheets (через n8n) | EventLog (outbox) + IntegrationInbox (идемпотентность); pull/ack событий; VK: message/comment, session, incoming; экспорт orders/marketing/purchases; automation: menu-tomorrow, users-by-segment, orders-summary, send-push, segments/refresh. |

---

## 3. Структура проекта

```
C:\обеды\
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma    # все модели и enum
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── server.ts
│   │       ├── app.ts           # Express, CORS, роуты
│   │       ├── config/          # env, logger
│   │       ├── middlewares/     # auth, rbac, validate, rateLimit, errorHandler, securityHeaders, requestId
│   │       ├── utils/           # date (dateKey, day range)
│   │       └── modules/
│   │           ├── auth/           # request-code, verify-code, dev-bypass
│   │           ├── public/         # cities, promos, slots, menu, orders, subscription-lead, push/register
│   │           ├── me/             # profile, orders, repeat, rating, onboarding, company join
│   │           ├── orders/         # admin orders, kitchen, kitchen/load, slots, production, events
│   │           ├── customers/      # list, get, update, tags, sleeping/emit, nudge
│   │           ├── companies/      # admin CRUD, ledger, orders; me join, my company
│   │           ├── analytics/      # overview, campaigns, finance-summary
│   │           ├── conversations/  # list, get, reply
│   │           ├── dishes/         # list, ingredients, patch
│   │           ├── menuDay/         # get/patch menu-day, items
│   │           ├── promos/         # admin CRUD promos
│   │           ├── pushTemplates/  # list, patch
│   │           ├── production/     # get, freeze, unfreeze, done
│   │           ├── notifications/  # send (admin)
│   │           ├── segments/       # refresh (admin)
│   │           ├── suppliers/      # list, create, import-price, purchases/recommendation
│   │           ├── automation/     # menu-tomorrow, users-by-segment, orders-summary, send-push, segments/refresh
│   │           ├── exports/        # orders, marketing, purchases
│   │           ├── integrations/   # vk/*, events/pull|ack, campaigns/sleeping/emit
│   │           ├── push/           # register device (service used by public + notifications)
│   │           └── ...
│   └── web/
│       ├── app/                 # App Router
│       │   ├── page.tsx         # главная (телефон)
│       │   ├── menu/, checkout/, orders/, subscription/, onboarding/
│       │   └── admin/           # login, orders, kitchen, menu-day, slots, promos, production, kitchen-load, push-templates, customers, companies, events, analytics, dishes, conversations
│       ├── components/
│       ├── lib/                 # publicApi, apiClient, mockFixtures, clientEnv
│       └── ...
├── docs/                       # audit, blueprint, qa, n8n, deploy, menu-data-model, integrations-automation
├── deploy/                     # docker-compose.prod, nginx
└── package.json                # workspaces, dev = api + web concurrently
```

**Назначение модулей API:** auth — SMS-коды и JWT; public — каталог и создание заказа без обязательного логина; me — личный кабинет (профиль, заказы, повтор, рейтинг, онбординг, компания); orders — админские заказы, кухня, слоты, production run, события; customers — CRM; companies — B2B и ledger; analytics — метрики; conversations — диалоги (VK); dishes/menuDay — каталог и редактор меню на день; promos/pushTemplates — контент; production — заморозка слотов; notifications/segments — рассылки и сегменты; suppliers — поставщики и закупки; automation/exports — для n8n; integrations — VK и outbox (pull/ack, sleeping).

---

## 4. Основные функции системы

| Функция | Реализация |
|---------|------------|
| **Регистрация/вход** | POST /auth/request-code (телефон) → SMS (в dev логируется маска) → POST /auth/verify-code → JWT в cookie; dev: POST /auth/dev-bypass (телефон 0 → админ без SMS). |
| **Заказ еды** | GET /public/menu (cityId, slotId, date) → выбор блюд → POST /public/orders (корзина, слот, адрес, телефон, имя, companyId опционально). Проверки: MenuDay/Menu, стоп-лист, capacity (maxOrdersPerDay + доп. после 21:00), ProductionRun FROZEN/DONE. |
| **Управление меню** | MenuDay + MenuDayItem на дату; GET/PATCH /admin/menu-day; редактор по категориям (цена, позиция, isAvailable, isStopped). Дубликат: legacy Menu/MenuItem по слотам. |
| **Доставка** | Слоты (DeliverySlot) по городу; лимиты и priceModifier; слоты возвращаются в /public/slots с remainingCapacity; доставка = базовая цена + priceModifier, бесплатно при пороге (на фронте). Нет отдельной сущности «курьер» или «рейс». |
| **Платежи** | Payment (CASH_ON_DELIVERY, UNPAID/PAID). СБП в UI — заглушка «скоро». Нет реальной оплаты онлайн. |
| **Админка** | Заказы (список, смена статуса), кухня (доска заказано/приготовлено, PATCH kitchen/prepared), загрузка по слотам, план на день, слоты (CRUD), меню на день, промо, продакшн (freeze/unfreeze/done), пуш-шаблоны, клиенты, компании (ledger, заказы), диалоги, события, аналитика (overview, campaigns, finance), блюда, поставщики, уведомления, сегменты. |

---

## 5. Data model (сущности и связи)

**Ядро:** City → DeliverySlot, MenuDay (cityId + date), MenuDayItem (menuDayId, dishId, price, position, isAvailable, isStopped). Dish (slug, category, price, calories, Recipe → RecipeIngredient ← Ingredient). Order (cityId, deliverySlotId, userId?, companyId?, deliveryDate, status, totalPrice, source) → OrderItem (dishId, quantity, snapshots). Payment, OrderStatusHistory, OrderRating.

**Пользователи:** User (phone, role) → CustomerProfile, AuthCode, UserCity, CompanyMember, CustomerStreak, UserSegment, DeviceToken.

**B2B:** Company (cityId, billingModel, slug) → CompanyMember, CompanyBonusLedger; Order.companyId, companyCoveredAmount, employeePayAmount.

**Меню и планирование:** Menu (legacy: cityId, deliverySlotId, date) → MenuItem. MenuPlan (cityId, startDate, endDate) → MenuPlanDay (cityId, date) → MenuPlanSlot (dishId, category, sortOrder); MenuDay.menuPlanDayId опционально.

**Кухня и продакшн:** KitchenPrepared (cityId, dishId, date, preparedQty). ProductionRun (cityId, date, deliverySlotId, status OPEN|FROZEN|DONE).

**Контент и маркетинг:** PromoBanner. PushTemplate (code, title, body). MarketingEvent (type, templateCode, usersTargeted, ordersGenerated). BoxPricing (cityId, deliverySlotId, price).

**Поставщики:** Supplier → SupplierPrice (ingredientId, price, unit, date). Ingredient уже связан с Recipe.

**Интеграции и коммуникация:** EventLog (type, payload, orderId, userId, processedAt). IntegrationInbox (source, externalId, payloadHash). Conversation → Message. VkSession (vkUserId, peerId, state, payload). SubscriptionLead, OnboardingQuiz, DishPreferenceEvent.

**Подписки:** Subscription (userId, cityId, lineType, status, startDate, endDate) — модель есть, полноценный флоу подписки не реализован.

---

## 6. Используемые технологии

| Категория | Стек |
|-----------|------|
| **Backend** | Node.js, Express 4, TypeScript, Prisma 6, PostgreSQL, Zod, bcryptjs, jsonwebtoken, cookie-parser, cors, helmet, morgan, express-rate-limit, dotenv, date-fns, csv-stringify |
| **Frontend** | Next.js 14, React 18, TypeScript, Tailwind CSS, SWR |
| **БД** | PostgreSQL, Prisma (migrate, generate, seed) |
| **Инфра** | Docker Compose (db, prod), concurrently (dev) |

---

## 7. Что уже реализовано

- Монорепо, один репозиторий, скрипты dev/build/seed.
- Полный цикл заказа: меню по дате/слоту, корзина, чекаут, создание заказа, страница успеха.
- Авторизация по SMS + dev-bypass; JWT, requireAuth/requireRole.
- Public API: cities, promos, slots (с remainingCapacity), menu (MenuDay или legacy Menu), orders (создание с проверками capacity и ProductionRun).
- Me: профиль, заказы, повтор заказа (draft+diff), рейтинг заказа, онбординг (quiz, either-or), присоединение к компании.
- Админ: заказы, смена статуса, кухня (доска + PATCH prepared), загрузка по слотам, план на день, слоты (CRUD), меню на день (редактор), промо, продакшн (freeze/unfreeze/done), пуш-шаблоны, клиенты (теги, nudge, sleeping emit), компании (CRUD, ledger, заказы), диалоги, события, аналитика (overview, campaigns, finance), блюда и ингредиенты, поставщики (CRUD, import-price, recommendation), уведомления (send), сегменты (refresh).
- Automation: menu-tomorrow, users-by-segment, orders-summary, send-push (с templateCode из PushTemplate), segments/refresh.
- Exports: orders, marketing, purchases (GET с X-Integration-Token).
- Интеграции: VK (message, comment, session, menu, incoming), events pull/ack, campaigns/sleeping/emit; EventLog outbox; IntegrationInbox для идемпотентности.
- Capacity: maxOrdersPerDay + логика «после 21:00 +10» (config/capacity.ts), SLOT_FULL/SLOT_FROZEN.
- Пуш: регистрация устройств, абстракция провайдера (stub), рассылка по сегментам/ids, логирование MarketingEvent.
- n8n: JSON-воркфлоу в docs/n8n-workflows (тест API, события, sleeping, VK callback, автопост, кухня, VK меню, пуши MENU_READY/LAST_CALL/LOST_USER, экспорт заказов/маркетинга в Sheets с rowKey dedupe, segments refresh); PostLog guard для VK меню.
- Документация: dev-start, check-what-we-have, qa-customer-flow, menu-data-model, integrations-automation, deploy, n8n-setup.

---

## 8. Что реализовано плохо или частично

- **Два источника меню:** MenuDay (приоритет) и legacy Menu/MenuItem; дублирование логики и риски расхождений; сид создаёт оба.
- **Подписка:** модель Subscription и страницы subscription/calendar — в основном заглушки; нет полноценного оформления подписки и списания доставок.
- **Платежи:** только CASH_ON_DELIVERY; СБП только UI «скоро»; нет вебхуков и статусов оплаты.
- **Пуш:** провайдер — заглушка (логирование), нет реальной отправки FCM/Web Push.
- **VK:** сценарий заказа через VK и связка с API есть, но витрина и флоу в VK требуют доработки под продакшн.
- **Аналитика:** overview/campaigns/finance есть, но дашборд может быть сырым; нет готовых отчётов под бухгалтерию.
- **Тесты:** скрипты test есть, покрытие кода, скорее всего, минимальное.
- **Роли:** KITCHEN/OPERATOR в схеме есть, в роутах в основном проверяется только ADMIN; разделение прав кухни/оператора не везде явное.
- **Фронт:** часть страниц может зависеть от одного города/слота по умолчанию; при отсутствии данных возможны краевые кейсы.

---

## 9. Что отсутствует

- Реальная онлайн-оплата (СБП или иная).
- Реальные пуш-уведомления (Firebase Admin / Web Push).
- Полный флоу подписки: выбор плана, привязка к календарю доставок, списание.
- Мобильные приложения (есть только PWA и готовность API по токенам).
- Отдельный сервис доставки/курьеров (слоты есть, рейсов/маршрутов нет).
- Глубокая аналитика и отчёты (например, по марже по блюдам, по компаниям).
- Полноценные E2E тесты и высокое unit-покрытие критичных сервисов.

---

# ЧАСТЬ 2. Технический аудит архитектуры

## 1. Архитектурные решения

- **Монорепо (apps/api + apps/web):** один репозиторий, общие скрипты; нет общих пакетов types в packages/* — типы не шалятся между API и Web явно.
- **REST API, модули по доменам:** каждый домен — папка (routes, controller, service, dto); единый app.ts подключает роуты; валидация Zod в middleware; централизованный errorHandler.
- **Одна БД, Prisma:** все таблицы в одной схеме; миграции версионированы; сид идемпотентный по slug/unique ключам.
- **Outbox (EventLog) + IntegrationInbox:** события пишутся в БД, n8n тянет pull и ack; дедупликация по externalId — разумно для масштаба одного региона.
- **Auth:** JWT в cookie; optional auth на всё приложение, местами requireAuth/requireRole; отдельный integration token для automation/exports.
- **Меню:** два слоя (MenuDay/MenuDayItem и Menu/MenuItem) — архитектурный долг; публичный API пытается скрыть это за одним контрактом.

## 2. Масштабируемость

- **Горизонтальная:** один инстанс API и один PostgreSQL; при росте нагрузки понадобятся реплики БД и несколько инстансов API за балансировщиком (без state в памяти — норм).
- **Читай нагрузка:** тяжёлые выборки (кухня, аналитика) — без пагинации/кэша; при большом числе заказов и событий нужны индексы и, возможно, материализованные представления или кэш.
- **События:** EventLog без партиционирования; при большом потоке событий таблица разрастётся, нужна ротация/архивация.
- **Сегменты и пуши:** refresh всех сегментов за один запрос — O(users); при сотнях тысяч пользователей нужен фоновый воркер и батчи.

## 3. Технический долг

- Два источника меню (Menu + MenuDay): дублирование, риск багов при изменении одного и не другого; сид поддерживает оба.
- Роли KITCHEN/OPERATOR не использованы последовательно в роутах (в основном ADMIN).
- Нет общих TypeScript-типов между API и Web (контракты по факту в Zod и ручном копировании).
- В orders.service был дублированный код (preparedRows) — уже исправлен; возможны похожие дубли в других сервисах.
- Порты и URL: фронт на 3005, в части доков изначально было 3000 — приведено к 3005.

## 4. Слабые места в коде

- Крупные сервисы (public.service, orders.service): много логики в одном файле; создание заказа с учётом capacity, ProductionRun, MenuDay/Menu — сложная функция, её стоит разбить на мелкие функции/хелперы.
- Ошибки: часть ошибок кидается строками, часть — кодами (SLOT_FULL, SLOT_FROZEN); унификация формата ошибок (code + message) не везде.
- Фронт: зависимость от NEXT_PUBLIC_* и одного города по умолчанию; при отсутствии данных возможны пустые экраны или неочевидные ошибки — нужны явные empty/error состояния везде.
- Нет слоя кэширования (Redis и т.п.); при росте нагрузки горячие данные (меню, слоты) лучше кэшировать.

## 5. Хороший фундамент

- Чёткое разделение public / me / admin / automation / integrations; контракты API понятны.
- Prisma-схема полная: индексы, уникальные ограничения, связи; миграции в порядке.
- Capacity и ProductionRun встроены в создание заказа — бизнес-правила в одном месте.
- Idempotency (IntegrationInbox, seed по slug/code), rate limits, CORS, security headers — база для продакшна есть.
- Документация (dev-start, qa, n8n, integrations, menu-data-model) даёт новому разработчику быстро войти в контекст.
- n8n-воркфлоу вынесены в JSON, защита от дублей в экспорте (rowKey), PostLog для VK — продумано под эксплуатацию.

## 6. Что лучше переписать

- **Меню:** постепенно уйти от Menu/MenuItem; оставить только MenuDay/MenuDayItem как источник правды; миграция данных и удаление legacy кода.
- **Крупные сервисы:** разбить public.service (createOrder, getPublicMenu) и orders.service (getKitchen) на меньшие функции и, при необходимости, вынести общую логику цен/capacity в отдельные модули.
- **Типы API↔Web:** ввести общий пакет (packages/types или shared) с типами запросов/ответов или генерировать клиент из OpenAPI.

## 7. Потенциальные проблемы масштабирования

- Один процесс API: при пиках (утро перед 21:00) возможна высокая нагрузка; нужен мониторинг и при необходимости несколько инстансов.
- EventLog и MarketingEvent растут неограниченно; нужна политика архивации/удаления старых записей.
- Сегментация: refresh всех пользователей в одном запросе не масштабируется; вынести в фоновую очередь и батчи.
- Большие выборки (orders, exports) без курсоров/стриминга — при десятках тысяч строк возможны таймауты и память; добавить пагинацию или потоковую выгрузку.

---

# ЧАСТЬ 3. Blueprint для другой нейросети

```
PROJECT OVERVIEW
- Monorepo: ready-meals (lunch delivery). Apps: api (Express, port 4000), web (Next.js 14 PWA, port 3005).
- Problem: Pre-order lunch delivery with slot/capacity control, kitchen board, B2B companies, VK and n8n automation.
- Users: end customers (PWA/VK), companies (B2B), admins/kitchen, n8n (exports, push, VK posts).
- Root: C:\обеды. Commands: npm run dev (api+web), docker compose up -d db, npm run seed (from root). DB: PostgreSQL, Prisma in apps/api.

SYSTEM ARCHITECTURE
- Frontend: Next.js 14 App Router, React 18, TypeScript, Tailwind, SWR. Pages: /, /menu, /checkout, /orders, /subscription*, /admin/*. Env: NEXT_PUBLIC_API_BASE_URL, NEXT_PUBLIC_USE_MOCK. Default city/slot from env.
- Backend: Express 4, TypeScript, Zod validation, JWT (cookie) for auth, X-Integration-Token for automation/exports. Routes: /auth, /public, /me, /admin/* (orders, kitchen, slots, menu-day, promos, production, push-templates, customers, companies, analytics, conversations, events, dishes, suppliers, notifications, segments), /automation, /exports, /integrations (VK, events pull/ack).
- DB: PostgreSQL, Prisma. Single schema. Migrations in apps/api/prisma. Seed: city, slots, dishes, MenuDay+MenuDayItem, promos, PushTemplates, admin user.
- Integrations: EventLog (outbox), IntegrationInbox (idempotency). n8n: docs/n8n-workflows JSONs; env API_BASE_URL, INTEGRATION_TOKEN, VK_*, GOOGLE_SHEETS_ID.

DATABASE MODEL
- Core: City, DeliverySlot (maxOrdersPerDay, priceModifier), Dish (slug, category, price, calories), MenuDay (cityId, date), MenuDayItem (dishId, price, isAvailable, isStopped), Order, OrderItem (snapshots), Payment, OrderStatusHistory, OrderRating. Legacy: Menu, MenuItem (cityId, slotId, date).
- Users: User (phone, role), CustomerProfile, AuthCode, UserCity, CompanyMember, CustomerStreak, UserSegment, DeviceToken.
- B2B: Company (slug, billingModel), CompanyBonusLedger.
- Planning: MenuPlan → MenuPlanDay → MenuPlanSlot; MenuDay.menuPlanDayId optional.
- Kitchen: KitchenPrepared (cityId, dishId, date, preparedQty), ProductionRun (cityId, date, deliverySlotId, status OPEN|FROZEN|DONE).
- Content: PromoBanner, PushTemplate, BoxPricing, MarketingEvent.
- Suppliers: Supplier, SupplierPrice (ingredientId, price, date). Ingredient, Recipe, RecipeIngredient.
- Comms: EventLog, IntegrationInbox, Conversation, Message, VkSession. SubscriptionLead, OnboardingQuiz, DishPreferenceEvent. Subscription (model exists, flow partial).

CORE FEATURES
- Auth: POST /auth/request-code, /verify-code → JWT. Dev: /auth/dev-bypass (phone 0 = admin).
- Order: GET /public/menu (cityId, slotId, date), POST /public/orders (validates capacity, ProductionRun, stop-list). Capacity: maxOrdersPerDay + extra after 21:00 (config/capacity.ts). Errors: SLOT_FULL, SLOT_FROZEN.
- Me: GET/PATCH /me, GET /me/orders, POST /me/orders/:id/repeat, rating, onboarding quiz/either-or, company join.
- Admin: orders (list, status), kitchen (board + PATCH prepared), kitchen/load, menu-day (get/patch), slots, promos, production (freeze/unfreeze/done), push-templates, customers, companies (ledger), analytics, conversations, events, dishes, suppliers, notifications/send, segments/refresh.
- Automation (X-Integration-Token): GET /automation/menu-tomorrow, users-by-segment, orders-summary; POST send-push (templateCode from PushTemplate), segments/refresh. GET /exports/orders|marketing|purchases. Integrations: VK (message, session, incoming), events pull/ack, campaigns/sleeping/emit.

TECH STACK
- API: Node, Express, TypeScript, Prisma 6, PostgreSQL, Zod, bcryptjs, jsonwebtoken, cookie-parser, cors, helmet, morgan, express-rate-limit, date-fns.
- Web: Next.js 14, React 18, TypeScript, Tailwind, SWR.
- Infra: Docker Compose (db), concurrently (dev).

CURRENT STATE
- Implemented: full order flow (menu→checkout→order→success), auth, me (orders, repeat, rating, onboarding, company), admin (all listed), capacity + ProductionRun, MenuDay editor, promos, push templates, segments, automation endpoints, exports, VK integrations, n8n workflows (13 JSONs), device token registration, supplier/purchase recommendation. Docs: dev-start, check-what-we-have, qa, n8n, integrations, menu-data-model.
- Partial: two menu sources (MenuDay + legacy Menu); subscription (model + stub UI); payments (only cash, SBP stub); push (provider stub); VK order flow; analytics depth; tests.

MISSING FEATURES
- Real online payment (SBP or other). Real push (FCM/Web Push). Full subscription flow. Courier/delivery runs. Deeper analytics/reporting. E2E and high unit test coverage. Optional: mobile native apps (API ready for tokens).
```

---

Конец документа. Используй Часть 1 для обзора «что есть», Часть 2 для решений по рефакторингу и масштабированию, Часть 3 — как краткий blueprint для передачи другой модели или команде.
