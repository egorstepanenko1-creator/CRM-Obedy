# Отчёт P0: PushTemplate, Kitchen Load, ProductionRun, Capacity

## 1. Доказательства в коде (rg)

```text
# SLOT_FROZEN
apps\web\app\checkout\page.tsx          — обработка SLOT_FROZEN при submit
apps\api\src\modules\public\public.service.ts — throw SLOT_FROZEN при FROZEN/DONE
apps\web\lib\publicApi.ts               — ApiErrorCode SLOT_FROZEN, handleResponse
apps\api\src\modules\public\public.controller.ts — ответ 400 + code SLOT_FROZEN

# PushTemplate
apps\api\prisma\schema.prisma           — model PushTemplate
apps\api\src\modules\pushTemplates\*     — dto, service, controller, routes
apps\web\app\admin\push-templates\page.tsx — страница админки

# Kitchen Load
apps\api\src\modules\orders\orders.service.ts — getKitchenLoad
apps\api\src\modules\orders\orders.controller.ts — getKitchenLoadHandler
apps\api\src\modules\orders\orders.routes.ts   — GET /admin/kitchen/load
apps\web\app\admin\kitchen-load\page.tsx      — страница загрузки по слотам

# ProductionRun
apps\api\src\modules\production\*       — dto, service, controller, routes
apps\api\src\app.ts                     — adminProductionRouter
apps\web\app\admin\production\page.tsx  — страница заморозки слотов
```

## 2. Затронутые файлы (список)

**Backend (API):**
- `apps/api/prisma/schema.prisma` — модель PushTemplate
- `apps/api/prisma/seed.ts` — сид PushTemplate (MENU_READY, STREAK_3, NEW_MENU)
- `apps/api/prisma/migrations/20260312000000_push_template/migration.sql` — миграция
- `apps/api/src/config/capacity.ts` — **NEW** cutoff 21:00, extra +10
- `apps/api/src/app.ts` — роутеры pushTemplates, production
- `apps/api/src/modules/public/public.service.ts` — ProductionRun check, getEffectiveCapacity в getPublicSlots и createPublicOrder
- `apps/api/src/modules/public/public.controller.ts` — обработка SLOT_FROZEN
- `apps/api/src/modules/orders/orders.dto.ts` — AdminKitchenLoadQuerySchema
- `apps/api/src/modules/orders/orders.service.ts` — getKitchenLoad, CAPACITY_ORDER_STATUSES
- `apps/api/src/modules/orders/orders.controller.ts` — getKitchenLoadHandler
- `apps/api/src/modules/orders/orders.routes.ts` — GET /admin/kitchen/load
- `apps/api/src/modules/pushTemplates/*` — **NEW** (dto, service, controller, routes)
- `apps/api/src/modules/production/*` — **NEW** (dto, service, controller, routes)

**Frontend (Web):**
- `apps/web/lib/publicApi.ts` — SLOT_FROZEN в кодах и handleResponse
- `apps/web/app/checkout/page.tsx` — сообщение SLOT_FROZEN, подпись «Нет мест» при remaining === 0
- `apps/web/app/admin/push-templates/page.tsx` — **NEW**
- `apps/web/app/admin/kitchen-load/page.tsx` — **NEW**
- `apps/web/app/admin/production/page.tsx` — **NEW**

**Docs:**
- `docs/qa-customer-flow.md` — сценарии 15–18, чеклист и скриншоты
- `docs/p0-report.md` — этот отчёт

## 3. Маршруты (URL + метод)

| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/admin/push-templates` | Список шаблонов пушей (админ) |
| PATCH | `/admin/push-templates/:id` | Обновить title/body/isActive (админ) |
| GET | `/admin/kitchen/load?cityId=&date=YYYY-MM-DD` | Загрузка по слотам (админ) |
| GET | `/admin/production?cityId=&date=YYYY-MM-DD` | Слоты + статус ProductionRun (админ) |
| POST | `/admin/production/freeze` | Заморозить слот (body: cityId, slotId, date) |
| POST | `/admin/production/unfreeze` | Открыть слот |
| POST | `/admin/production/done` | Завершить слот |

При создании заказа: если ProductionRun для слота/даты в статусе FROZEN или DONE → ответ **400** с `error.code: "SLOT_FROZEN"`, сообщение «Приём заказов на этот слот закрыт».

## 4. Миграции и команды

**Новая миграция:**
- `20260312000000_push_template` — таблица PushTemplate (code unique, title, body, isActive, createdAt).

**Команды:**
```bash
cd apps/api
npx prisma migrate deploy   # применить миграции
npx prisma generate         # обновить клиент
npm run seed                # сид в т.ч. PushTemplate (upsert by code)
```

## 5. Конфиг ёмкости «до 21:00 + 10»

- `apps/api/src/config/capacity.ts`: CUTOFF_HOUR (env, по умолчанию 21), EXTRA_CAPACITY_AFTER_CUTOFF (env, по умолчанию 10).
- До 21:00 дня перед доставкой: эффективная ёмкость = maxOrdersPerDay слота.
- После 21:00: эффективная ёмкость = maxOrdersPerDay + 10.
- При создании заказа при превышении лимита возвращается SLOT_FULL с текстом «Лимит на этот день/слот исчерпан».
- На чекауте слоты с remaining === 0 отключены, подпись «Нет мест».

## 6. Скриншоты (что снять)

1. **`/admin/push-templates`** — таблица код | заголовок | текст | активен | действия.
2. **`/admin/kitchen-load`** — город + дата, таблица слот | заказов | модификатор.
3. **`/admin/production`** — город + дата, таблица слот | заказов | статус | действие, кнопки Заморозить/Открыть/Завершить.
4. **`/checkout`** — слот с «Нет мест» (если remaining = 0).
5. **Чекаут после заморозки слота** — сообщение «Приём заказов на этот слот закрыт…».

## 7. git diff --stat (если git доступен)

Выполните в корне репозитория:
```bash
git diff --stat
```
Ожидаются изменения в перечисленных выше файлах; при необходимости разбейте по коммитам (push-templates, kitchen-load, production, capacity, qa).
