# PROJECT INTEL REPORT — Daily Kitchen (Ready Meals)

**Product name (target):** Daily Kitchen  
**Repo name:** ready-meals (monorepo)  
**Purpose:** Pre-order lunch delivery — "today order → tomorrow kitchen cooks + delivers". Fixed daily menu (2 soups, 2 hot, 2 salads, extras). Lunch Box = Soup + Hot + Salad ≈ 390 RUB. Orders close 21:00. Delivery 11:00–14:00. Capacity ~60/day.  
**Core UX concept:** "Tomorrow Lunch Builder".

**Scope of this report:** Repository analysis for frontend rebuild. Backend and API contracts must be preserved. v0-generated UI package (zip) is not unpacked here; Phase 2+ will integrate it.

---

## 1) API endpoints used by the frontend

### Customer app (public + me)

| Method | Endpoint | Used by | Purpose |
|--------|----------|--------|---------|
| GET | `/public/cities` | menu, checkout, admin (cities dropdown) | List active cities |
| GET | `/public/promos` | menu | Active promo banners |
| GET | `/public/slots?cityId=&date=` | menu, checkout, orders | Delivery slots with capacity (remaining, priceModifier) |
| GET | `/public/menu?cityId=&slotId=&date=YYYY-MM-DD` | menu, checkout | Daily menu by category (SOUP, MAIN, SALAD, EXTRA) |
| POST | `/public/orders` | checkout | Create order (body: cityId, slotId, deliveryDate, customerName, phone, address, comment?, items, applyBoxPricing?, companyId?, companySlug?) |
| POST | `/public/subscription-lead` | subscription/info | Lead form (name, phone, consent) |
| GET | `/public/companies/by-slug?slug=` | join/[companySlug] | Company by slug for join flow |
| POST | `/auth/request-code` | login, admin login, join | Request SMS code (body: phone) |
| POST | `/auth/verify-code` | login | Verify code, get JWT (body: phone, code) |
| POST | `/auth/dev-bypass` | admin login (dev) | Login without SMS (e.g. phone 0 → admin) |
| GET | `/me` | profile, checkout (profile complete) | Current user + profile |
| PATCH | `/me/profile` | profile | Update name, defaultAddress |
| GET | `/me/orders` | orders | My orders (auth) |
| POST | `/me/orders/:orderId/repeat` | orders | Repeat order → draft + diff |
| GET | `/me/orders/:orderId/rating` | orders | Get rating if exists |
| POST | `/me/orders/:orderId/rating` | orders | Submit rating (kitchenStars, deliveryStars, menuStars) |
| POST | `/me/company/join` | join | Join company (body: companyId, slug, etc.) |
| POST | `/me/onboarding/quiz` | onboarding | Save quiz |
| POST | `/me/preferences/either-or` | onboarding | Either-or preference |

### Admin app (Bearer token in Authorization; token in localStorage `admin_token`)

| Method | Endpoint | Page |
|--------|----------|------|
| GET | `/public/cities` | orders, kitchen, kitchen-load, production, menu-day, companies |
| GET | `/public/slots?cityId=` | kitchen, orders |
| GET | `/admin/orders?cityId=&slotId=&deliveryDate=&status=` | admin/orders |
| PATCH | `/admin/orders/:id/status` | admin/orders |
| GET | `/admin/orders-kitchen?cityId=&slotId=&deliveryDate=` | admin/kitchen |
| PATCH | `/admin/kitchen/prepared` | admin/kitchen |
| GET | `/admin/kitchen/daily-plan?cityId=&date=` | (daily plan) |
| GET | `/admin/kitchen/load?cityId=&date=` | admin/kitchen-load |
| GET | `/admin/slots` | admin/slots |
| PATCH | `/admin/slots/:id` | admin/slots |
| GET | `/admin/menu-day?cityId=&date=` | admin/menu-day |
| PATCH | `/admin/menu-day/items/:id` | admin/menu-day |
| GET | `/admin/dishes` | admin/menu-day (dish options) |
| PATCH | `/admin/dishes/:id` | admin/menu-day, admin/dishes |
| GET | `/admin/promos` | admin/promos |
| POST | `/admin/promos` | admin/promos |
| PATCH | `/admin/promos/:id` | admin/promos |
| GET | `/admin/production?cityId=&date=` | admin/production |
| POST | `/admin/production/freeze` | admin/production |
| POST | `/admin/production/unfreeze` | admin/production |
| POST | `/admin/production/done` | admin/production |
| GET | `/admin/push-templates` | admin/push-templates |
| PATCH | `/admin/push-templates/:id` | admin/push-templates |
| GET | `/admin/customers?` | admin/customers |
| GET | `/admin/customers/:userId` | admin/customers/[userId] |
| PATCH | `/admin/customers/:userId` | admin/customers/[userId] |
| POST | `/admin/customers/:userId/tags/add` | admin/customers/[userId] |
| POST | `/admin/customers/:userId/tags/remove` | admin/customers/[userId] |
| POST | `/admin/customers/:userId/nudge` | admin/customers/[userId] |
| POST | `/admin/customers/sleeping/emit` | admin/customers |
| GET | `/admin/companies?` | admin/companies |
| GET | `/admin/companies/:id` | admin/companies/[id] |
| GET | `/admin/companies/:id/ledger` | admin/companies/[id] |
| GET | `/admin/companies/:id/orders` | admin/companies/[id] |
| POST | `/admin/companies/:id/members/invite` | admin/companies/[id] |
| GET | `/admin/analytics/overview` | admin/analytics/overview |
| GET | `/admin/analytics/campaigns` | admin/analytics/campaigns |
| GET | `/admin/events?` | admin/events |
| GET | `/admin/conversations` | admin/conversations |
| GET | `/admin/conversations/:id` | admin/conversations/[id] |
| POST | `/admin/conversations/:id/reply` | admin/conversations/[id] |
| GET | `/admin/dishes` | admin/dishes |
| PATCH | `/admin/dishes/:id` | admin/dishes |

**API base URL:** `NEXT_PUBLIC_API_BASE_URL` (e.g. `http://localhost:4000`). Customer and admin both use this; admin adds `Authorization: Bearer <token>` via `apiClient.apiFetch`.

---

## 2) Menu-related endpoints

- **GET /public/menu?cityId=&slotId=&date=YYYY-MM-DD**  
  - **Backend behavior:** Prefers **MenuDay** for (cityId, date). If found, returns items from **MenuDayItem** (price, isAvailable, isStopped) + Dish. Grouped by category: SOUP, MAIN, SALAD, EXTRA.  
  - If no MenuDay, **fallback** to legacy **Menu** (cityId + slotId + date) + MenuItem.  
  - Response: `{ date, city, slot, boxPricing: { price } | null, categories: { SOUP, MAIN, SALAD, EXTRA: [] } }`. Each dish: id, name, category, price, weightGrams, lineType, description, calories, imageUrl/photoUrl, isAvailable, isStopped.

- **GET /public/slots?cityId=&date=**  
  - Returns slots with `remaining` / `remainingCapacity` (from capacity logic: maxOrdersPerDay + extra after 21:00), `priceModifier`, `incentiveType`, `incentiveLabel`.

- **Admin menu:**  
  - **GET /admin/menu-day?cityId=&date=** — get or create MenuDay for (cityId, date); returns items grouped by category.  
  - **PATCH /admin/menu-day/items/:id** — update MenuDayItem (isAvailable, price, position, isStopped, maxQty).  
  - **GET /admin/dishes** — list dishes for picker.

**Critical:** Frontend MUST use the same contract as GET /public/menu. Backend already uses MenuDay as primary; legacy Menu is fallback only. New UI must not assume legacy-only fields.

---

## 3) Order creation flow

1. **Inputs (from frontend):**  
   `cityId`, `slotId`, `deliveryDate` (YYYY-MM-DD), `customerName`, `phone`, `address`, `comment?`, `items: [{ dishId, qty }]`, `applyBoxPricing?`, `companyId?`, `companySlug?`.

2. **Backend checks (public.service createPublicOrder):**  
   - Delivery date not in the past.  
   - City and slot exist.  
   - **ProductionRun:** if status FROZEN or DONE for (cityId, date, slotId) → 400 SLOT_FROZEN.  
   - **Menu:** resolves dishes from **MenuDay** (cityId, date) or legacy **Menu** (cityId, slotId, date). Validates each item (dish in menu, not stopped, qty within max).  
   - **Capacity:** if slot has maxOrdersPerDay, counts orders (NEW/CONFIRMED) for (slotId, deliveryDate); uses `getEffectiveCapacity(maxOrdersPerDay, count, deliveryDate)` (adds +10 after 21:00). If remaining ≤ 0 → 409 SLOT_FULL.  
   - **Pricing:** uses BoxPricing if applyBoxPricing and cart has 1 soup + 1 main + 1 salad; else item prices. Company billing snapshot if companyId.  
   - Creates Order + OrderItems + Payment (UNPAID, CASH_ON_DELIVERY) + OrderStatusHistory; optional EventLog (ORDER_CREATED); CustomerStreak update; company ledger if applicable.

3. **Response:** `{ orderId: string, currentStreak?: number }`.

4. **Frontend:** Sends POST from checkout; on success redirects to success page with orderId; on SLOT_FULL / SLOT_FROZEN shows message and allows slot change.

---

## 4) Data models used by the API (menu & orders)

- **City** — id, name, isActive.  
- **DeliverySlot** — id, cityId, name, cutoffTime, startTime, endTime, isActive, maxOrdersPerSlot, maxOrdersPerDay, priceModifier, incentiveType, incentiveLabel.  
- **MenuDay** — id, cityId, date (UTC midnight), menuPlanDayId (optional). One per (cityId, date).  
- **MenuDayItem** — id, menuDayId, dishId, price, position, isAvailable, isStopped, maxQty.  
- **Dish** — id, slug, name, category (SOUP|MAIN|SALAD|EXTRA), price, costPrice, weightGrams, lineType, description, calories, photoUrl, isActive.  
- **BoxPricing** — cityId, deliverySlotId, price (Lunch Box price).  
- **Order** — id, cityId, deliverySlotId, userId?, companyId?, customerName, phone, address, comment, status (NEW|CONFIRMED|DELIVERED|CANCELLED), deliveryDate, totalPrice, source (PWA|VK|…), applyBoxPricing, boxPriceApplied, companyCoveredAmount, employeePayAmount, etc.  
- **OrderItem** — orderId, dishId, nameSnapshot, priceSnapshot, categorySnapshot, quantity.  
- **ProductionRun** — cityId, date, deliverySlotId, status (OPEN|FROZEN|DONE).  
- **PromoBanner** — id, title, description, imageUrl, linkUrl, isActive, position, startDate, endDate.

Legacy (avoid for new frontend): **Menu** (cityId, deliverySlotId, date), **MenuItem** (menuId, dishId, isAvailable, sortOrder). Backend still uses them as fallback when MenuDay is missing.

---

## 5) Prisma schema relevant to menus and orders

```prisma
model MenuDay {
  id             String       @id @default(cuid())
  cityId         String
  date           DateTime    // UTC midnight
  menuPlanDayId  String?
  city           City        @relation(...)
  menuPlanDay    MenuPlanDay? @relation(...)
  items          MenuDayItem[]
  @@unique([cityId, date])
}

model MenuDayItem {
  id          String   @id @default(cuid())
  menuDayId   String
  dishId      String
  price       Int
  position    Int      @default(0)
  isAvailable Boolean  @default(true)
  isStopped   Boolean  @default(false)
  maxQty      Int?
  menuDay     MenuDay  @relation(...)
  dish        Dish     @relation(...)
  @@unique([menuDayId, dishId])
}

model Menu { ... }   // legacy: cityId, deliverySlotId, date
model MenuItem { ... } // legacy: menuId, dishId, isAvailable, sortOrder

model Order {
  id, cityId, deliverySlotId, userId?, companyId?, customerName, phone, address,
  status, deliveryDate, totalPrice, source, applyBoxPricing, boxPriceApplied, ...
  items OrderItem[]
}

model OrderItem {
  orderId, dishId, nameSnapshot, priceSnapshot, categorySnapshot, quantity
}

model ProductionRun {
  cityId, date, deliverySlotId, status (OPEN|FROZEN|DONE)
}

model BoxPricing { cityId, deliverySlotId, price }
model DeliverySlot { ..., maxOrdersPerDay?, priceModifier, incentiveType, incentiveLabel }
```

---

## 6) Authentication flow

- **Customer (client):**  
  1. POST `/auth/request-code` with `{ phone }`.  
  2. User receives SMS (in dev, code may be logged/masked).  
  3. POST `/auth/verify-code` with `{ phone, code }` → response includes JWT.  
  4. Frontend stores token in `localStorage` under key **`client_token`** (see publicApi / clientAuth).  
  5. Authenticated requests to `/me/*` send `Authorization: Bearer <client_token>`.

- **Admin (dev shortcut):**  
  1. POST `/auth/dev-bypass` (only in NODE_ENV=development) with body that includes phone (e.g. "0") → returns JWT.  
  2. Frontend stores in **`admin_token`** (apiClient.setAuthToken).  
  3. All admin requests use `apiFetch` which adds `Authorization: Bearer <admin_token>`.  
  4. On 401, frontend clears admin_token and redirects to /admin/login.

- **Admin (production-style):** Same as customer: request-code → verify-code; then store token as admin (role returned by backend).

---

## 7) Existing frontend architecture

- **Framework:** Next.js 14 (App Router), React 18, TypeScript, Tailwind, SWR (used in places).
- **Entry:** `app/layout.tsx` (root), `app/page.tsx` (landing: phone input). Customer routes: `app/menu`, `app/checkout`, `app/checkout/success`, `app/orders`, `app/subscription`, `app/subscription/info`, `app/subscription/calendar`, `app/onboarding`, `app/join/[companySlug]`. Admin: `app/admin/layout.tsx` (auth guard), `app/admin/login`, `app/admin/orders`, `app/admin/kitchen`, `app/admin/kitchen-load`, `app/admin/menu-day`, `app/admin/slots`, `app/admin/promos`, `app/admin/production`, `app/admin/push-templates`, `app/admin/customers`, `app/admin/companies`, `app/admin/analytics/*`, `app/admin/events`, `app/admin/conversations`, `app/admin/dishes`.
- **API layer:**  
  - **lib/publicApi.ts** — customer: getCities, getPromos, getSlots, getMenu, createOrder, getMyOrders, getMe, updateProfile, requestCode, verifyCode, devBypassAdmin, getOrderRating, submitOrderRating, onboarding/quiz, preferences/either-or, subscription-lead. Uses `NEXT_PUBLIC_API_BASE_URL`; when `NEXT_PUBLIC_USE_MOCK=true` returns mock data. Defines PublicApiError (codes: NETWORK_ERROR, TIMEOUT, MENU_NOT_PUBLISHED, SLOT_FULL, SLOT_FROZEN, VALIDATION_ERROR, UNKNOWN).  
  - **lib/apiClient.ts** — getApiBaseUrl (re-export from publicApi), getAuthToken/setAuthToken (admin_token), apiFetch<T>(path, options) with Bearer and JSON; on 401 clears admin_token and redirects to /admin/login.
- **Auth (client):** lib/clientAuth.ts (client_token, useClientAuth, clientLoginWithPhone). lib/auth.ts (useAuth for admin).  
- **State:** Cart in localStorage (`client_cart`). Checkout draft in sessionStorage/localStorage (`checkoutDraft`, `checkoutRepeatMeta`, `client_profile_draft`, `recent_addresses`).  
- **Config:** lib/clientEnv.ts (DEFAULT_CITY_SLUG, DEFAULT_SLOT_NAME_TODAY/TOMORROW, SHOW_CITY_PICKER, USE_MOCK, API_BASE_URL). lib/delivery.ts (DELIVERY_BASE_RUB, FREE_DELIVERY_THRESHOLD_RUB).  
- **Components:** BackButton, MenuSkeleton, ApiErrorState, EmptyState, UpdateBanner, ApiRequiredScreen, etc. No shared design system or shadcn; Tailwind only.  
- **Port:** Next.js dev runs on **3005** (package.json "dev": "next dev -p 3005").

---

## 8) Problems in the current frontend

- **No single design system:** Ad-hoc Tailwind; no tokens for colors/typography/spacing; no shared Button/Card/Input. Hard to align with v0 and keep consistency.
- **Dual API entry points:** Customer code uses `publicApi` (with mock); admin and some pages use `apiClient`. getApiBaseUrl lives in publicApi and is re-exported by apiClient; join page imports getApiBaseUrl from apiClient. Minor duplication and confusion.
- **Heavy pages:** menu/page.tsx and checkout/page.tsx are large (600+ and 500+ lines); cart logic, date/slot resolution, and UI mixed. Hard to maintain and test.
- **Types:** Menu/dish/slot types repeated (e.g. Slot, Dish, MenuResponse) in pages and publicApi; no shared types package from API. Risk of drift from backend response shape.
- **Default city/slot:** Relies on env (DEFAULT_CITY_SLUG, DEFAULT_SLOT_NAME_TODAY/TOMORROW). If API returns different slug/name or missing default, UI can break or show wrong data.
- **Error handling:** PublicApiError used in places; elsewhere raw strings or no handling. SLOT_FULL/SLOT_FROZEN handled on checkout; menu page should handle MENU_NOT_PUBLISHED and empty state.
- **No /features or /hooks structure:** Logic and UI not separated; hooks (e.g. useClientAuth) exist but feature-based folders are missing.
- **Admin and customer in one app:** Same codebase; admin layout guards by token. Fine for now but separation (e.g. /app/(customer) and /app/(admin)) could clarify routes.
- **Build:** next.config may be in next.config.mjs or missing; tsconfig is standard. No explicit path aliases for `@/` in the intel (some imports use relative paths like `../../lib/publicApi`).
- **PWA:** Possible manifest/service worker present; not verified in this report. Mobile-first required for Daily Kitchen.

---

## 9) Legacy menu models & duplicate logic

- **Legacy models:** **Menu** (cityId, deliverySlotId, date) and **MenuItem** (menuId, dishId, isAvailable, sortOrder). Backend getPublicMenu uses them only when MenuDay is absent for (cityId, date). createPublicOrder also falls back to Menu for building menuDishMap. New frontend must not depend on slotId for menu content; menu is per city+date, and slot is only for delivery time and capacity. So frontend should call GET /public/menu with (cityId, slotId, date) — slotId is still required by API for legacy fallback and box pricing; backend could be refactored later to relax slotId when MenuDay exists.
- **Duplicate logic:**  
  - getDateKey implemented in both publicApi and menu page.  
  - Slot/Dish/MenuResponse types defined in publicApi and re-declared or extended in pages.  
  - Delivery threshold and min order (300) appear in frontend and backend; single source of truth should be backend, frontend only for display.

---

## 10) Broken build / config

- **TypeScript:** No project-wide typecheck script in root; apps/web has `next lint`. Previous fixes: duplicate `preparedRows` in orders.service (fixed); missing getSlotsHandler import in orders.routes (fixed). Recommend running `npm run build` from root and `cd apps/web && npx tsc --noEmit` to confirm no TS errors.
- **Ports:** API 4000, Web 3005. Doc and .env must use 3005 for frontend URL.
- **Env:** apps/web/.env.local must have NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 (or production API URL). Missing causes "NEXT_PUBLIC_API_BASE_URL не задан" and redirect to ApiRequiredScreen or similar.
- **Join page:** Imports getApiBaseUrl from `../../../lib/apiClient` (apiClient re-exports from publicApi) — correct but inconsistent with other customer pages that import from publicApi.

---

## 11) Summary for v0 integration

- **Preserve:** All backend routes and contracts; MenuDay-based GET /public/menu and POST /public/orders; auth flow (request-code, verify-code, client_token / admin_token); capacity and ProductionRun behavior; box pricing and company fields.
- **Frontend must:** Use GET /public/menu (cityId, slotId, date) and GET /public/slots for Tomorrow Lunch Builder; POST /public/orders with the same body; handle SLOT_FULL, SLOT_FROZEN, MENU_NOT_PUBLISHED; show order closing countdown (21:00), capacity indicator, Lunch Box summary, delivery progress (e.g. free delivery threshold); keep cart/draft persistence if desired (or replace with v0 state).
- **Do not:** Depend on legacy Menu/MenuItem in UI; change API contracts; move business rules (capacity, pricing, validation) to frontend.
- **Next step:** Unpack and analyze the v0 zip (screens and components), then map them to these endpoints and data shapes in Phase 2+.

---

*End of PROJECT INTEL REPORT. Use this for Phase 2 (stabilization), Phase 3 (frontend architecture), and Phase 5–7 (customer app + backend integration + product logic).*
