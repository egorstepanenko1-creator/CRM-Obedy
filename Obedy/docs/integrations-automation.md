# Platform integrations & automation

## Auth

- **Public:** no auth or optional Bearer (client token) for `POST /public/push/register` (userId attached when logged in).
- **Admin:** Bearer JWT, role ADMIN.
- **Automation / Exports:** header `X-Integration-Token` (same as n8n).

---

## 1. Device tokens & push

- **POST /public/push/register**  
  Body: `{ "phone": "+7...", "platform": "IOS"|"ANDROID"|"WEB", "token": "fcm-or-web-push-token" }`  
  Registers or updates device token; if request is authenticated, links to userId.

- **POST /admin/notifications/send**  
  Body: `{ "title": "...", "body": "...", "templateCode": "MENU_READY", "phoneIds": ["+7..."], "userIds": ["cuid"] }`  
  At least one of `phoneIds` or `userIds` required. Sends via FCM (stub by default), logs MarketingEvent.

---

## 2. User segments

- Segments: `NEW_USER`, `ACTIVE_USER`, `STREAK_USER`, `LOST_USER`, `SUBSCRIPTION_USER`, `OFFICE_CLIENT`.
- **POST /admin/segments/refresh** — recomputes segments for all CLIENT users (run daily via cron or n8n).

---

## 3. Automation (n8n)

Base URL: `/automation`. Header: `X-Integration-Token: <INTEGRATION_TOKEN>`.

| Method | Path | Query/Body | Description |
|--------|------|------------|-------------|
| GET | /menu-tomorrow | cityId?, date? (YYYY-MM-DD) | Menu for tomorrow (or given date). |
| GET | /users-by-segment | segment= | List userId + phone for segment. |
| GET | /orders-summary | date?, cityId? | Total orders, revenue, by slot. |
| POST | /send-push | body: title, body, templateCode?, segment?, phoneIds?, userIds? | Send push by segment and/or ids. |

---

## 4. Suppliers & purchases

- **GET /admin/suppliers** — list suppliers.
- **POST /admin/suppliers** — create: `{ "name": "...", "contact": "..." }`.
- **POST /admin/suppliers/import-price** — body: `{ "supplierId", "date": "YYYY-MM-DD", "rows": [{ "ingredientName", "price", "unit" }] }`.  
  Matches ingredients by name (case-insensitive), upserts SupplierPrice. For CSV/Excel, parse in n8n and send this JSON.
- **GET /admin/purchases/recommendation** — query: `date`, `cityId?`. Returns ingredient demand from orders + recipes and best supplier price per ingredient.

---

## 5. Exports (n8n → Google Sheets)

Base URL: `/exports`. Header: `X-Integration-Token`.

| Method | Path | Query | Response |
|--------|------|--------|----------|
| GET | /orders | date?, cityId? | `{ date, orders: [...] }` |
| GET | /marketing | limit? (default 500) | `{ events: [...] }` |
| GET | /purchases | date? | `{ date, rows: [{ supplierName, ingredientName, unit, price }] }` |

---

## 6. Mobile readiness

- Token auth: use existing Bearer JWT (e.g. after SMS login).
- **POST /public/push/register** — register device token (phone + platform + token); optional auth to link userId.
- Push sending: abstracted in `pushProvider`; replace FCM stub with Firebase Admin SDK when ready.

---

## Migrations

- `20260315000000_platform_integrations` — DeviceToken, UserSegment, MarketingEvent, Supplier, SupplierPrice, MenuPlan, MenuPlanDay.menuPlanId, MenuDay.menuPlanDayId.

Apply: `cd apps/api && npx prisma migrate deploy`
