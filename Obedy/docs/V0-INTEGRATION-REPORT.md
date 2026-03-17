# V0 Integration Report (Phase 2.5 + Phase 3)

## Zip status and unpack

- **Location:** `docs/_v0_import/`. Zip found: `b_fZ2emyKFQzu-1772636460045.zip`.
- **Unpacked to:** `docs/_v0_import/unpacked/` (done). All sections below are filled from the unpacked v0 package.

---

## Phase 2.5 — V0 package inventory

### 1) Screens included (v0)

| v0 file | Purpose | Our route |
|---------|---------|-----------|
| `components/screens/menu-screen.tsx` | Menu + countdown + capacity + lunch box + categories + sticky cart | `/menu` |
| `components/screens/checkout-screen.tsx` | Checkout form, slots, payment, address, order success | `/checkout`, `/checkout/success` |
| `components/screens/orders-screen.tsx` | Order list (mock), status chips | `/orders` |
| `components/screens/profile-screen.tsx` | Profile / account | Profile (header or `/me`) |
| `components/screens/subscribe-screen.tsx` | Subscription CTA | `/subscription` |

### 2) Components included (v0)

| v0 component | Role |
|--------------|------|
| `menu-header.tsx` | Logo, "Menu for {tomorrow}", Bell/User buttons |
| `countdown-timer.tsx` | Countdown to cutoff (21:00 hardcoded) |
| `capacity-indicator.tsx` | "Spots left" bar (uses MAX_CAPACITY, CURRENT_ORDERS from menu-data) |
| `lunch-box-builder.tsx` | Soup/Hot/Salad slots, progress, complete state |
| `category-tabs.tsx` | soup | hot | salad | extra tabs, scroll-to |
| `menu-section.tsx` | Renders TOMORROW_MENU by category + DishCard |
| `dish-card.tsx` | Dish image, name, description, weight, price, +/check, isPopular |
| `sticky-cart.tsx` | Free delivery progress, total, "Lunch Box Ready" / "Continue Building" |
| `cart-context.tsx` | Cart state: lunchBox (soup/hot/salad), items (extras), totalPrice, isLunchBoxComplete, lunchBoxPrice |
| `bottom-nav.tsx` | Bottom navigation |
| `theme-provider.tsx` | Theme wrapper |
| `components/ui/*` | button, card, input, badge, dialog, tabs, skeleton, etc. (shadcn-style) |

### 3) Tokens / theme files (v0)

| File | Content |
|------|--------|
| `app/globals.css` | `:root` + `.dark` CSS variables: `--background`, `--foreground`, `--card`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius` (0.875rem), chart/sidebar. `@theme inline` maps to Tailwind. |
| `styles/globals.css` | Alternate theme (neutral); `--radius: 0.625rem`; Geist font. |

v0 uses **oklch** colors and semantic names (primary, muted, destructive). We use **hex** `brand.*` (lightBg, surface, soft, accent, deep, success, mint). Integration: map v0 semantic tokens to our brand palette or keep v0 palette and only override primary/accent to match brand.

### 4) Assumptions baked into v0 UI (must not stay hardcoded)

| Assumption | Where | Our contract / action |
|------------|--------|------------------------|
| **Close time 21:00** | `countdown-timer.tsx`: `cutoff.setHours(21, 0, 0, 0)` | Central config: e.g. `ORDER_CLOSE_HOUR = 21`; feed into CountdownTimer. |
| **Free delivery threshold 500** | `menu-data.ts`: `FREE_DELIVERY_THRESHOLD = 500`; `checkout-screen.tsx`: `totalPrice >= 500 ? 0 : 99` | Central config: e.g. `FREE_DELIVERY_THRESHOLD = 650`, `DEFAULT_DELIVERY_FEE = 50`. |
| **Lunch box price 390** | `menu-data.ts`: `LUNCH_BOX_PRICE = 390` | Remove; use `boxPricing.price` from GET `/public/menu`. |
| **Capacity 60 / 43** | `menu-data.ts`: `MAX_CAPACITY = 60`, `CURRENT_ORDERS = 43`; `capacity-indicator.tsx` | Remove; use `remaining` / `remainingCapacity` from GET `/public/slots`. |
| **Static TOMORROW_MENU** | `lib/menu-data.ts`: `TOMORROW_MENU` array | Discard; data from GET `/public/menu` only (MenuDay-based). |
| **Category keys** | v0: `soup` \| `hot` \| `salad` \| `extra` (lowercase) | API: `SOUP` \| `MAIN` \| `SALAD` \| `EXTRA`. Map: soup↔SOUP, hot↔MAIN, salad↔SALAD, extra↔EXTRA. |
| **Dish shape** | v0: `id`, `name`, `description`, `weight`, `price`, `image`, `category`, `calories?`, `isPopular?` | API: `id`, `name`, `description`, `weightGrams`, `price`, `imageUrl`/`photoUrl`, `category`, `calories`, `isAvailable`, `isStopped`. Map `weight` ← weightGrams + " g", `image` ← imageUrl; drop isPopular or derive from API if we add it later. |
| **Delivery slots** | `checkout-screen.tsx`: `DELIVERY_SLOTS` hardcoded 11–12, 12–13, 13–14 | Use GET `/public/slots` (startTime, endTime, remaining, priceModifier). |
| **Delivery fee 99** | `checkout-screen.tsx`: `deliveryFee = totalPrice >= 500 ? 0 : 99` | Use central config (e.g. 50) and free-delivery threshold from config. |
| **Order success** | "Order Placed!" + Back to Menu | Use API response `orderId`, `currentStreak`; redirect to `/checkout/success?orderId=...`. |
| **Orders list** | `orders-screen.tsx`: `MOCK_ORDERS` | Replace with GET `/me/orders`; map API status (NEW, CONFIRMED, DELIVERED, etc.) to v0 status labels. |

---

## Mapping tables (UI ↔ API)

### GET `/public/menu` ↔ UI (MenuDay-based)

| API field | Type | v0 UI field / usage | Adaptation |
|-----------|------|----------------------|------------|
| `date` | string (YYYY-MM-DD) | Menu header "Menu for {date}" | Format for display; use for requests. |
| `city.id`, `city.name` | — | City context (we often default one city) | Pass cityId to getMenu. |
| `slot.id`, `slot.name`, `slot.startTime`, `slot.endTime` | — | Slot selector on menu/checkout | Use for slot selection and labels. |
| `boxPricing` | `{ price: number } \| null` | Lunch box total when 1 soup + 1 main + 1 salad | When box complete, show `boxPricing.price` and send `applyBoxPricing: true`. Do **not** sum dish prices for box. |
| `categories.SOUP` | array of dish objects | Category "soup" | Map SOUP → soup; filter `isAvailable === true` (and optionally hide `isStopped`). |
| `categories.MAIN` | array | Category "hot" | Map MAIN → hot. |
| `categories.SALAD` | array | Category "salad" | Map SALAD → salad. |
| `categories.EXTRA` | array | Category "extra" | Map EXTRA → extra. |
| Dish: `id` | string | dish.id, cart keys | Use as `dishId` in order items. |
| Dish: `name` | string | dish.name | Direct. |
| Dish: `description` | string \| null | dish.description | Direct (empty string if null). |
| Dish: `weightGrams` | number \| undefined | dish.weight | Format as e.g. `${weightGrams} g` or "350 ml" if we add unit. |
| Dish: `price` | number | dish.price | Direct. |
| Dish: `imageUrl` \| `photoUrl` | string \| null | dish.image | Use for Next Image src; fallback placeholder if null. |
| Dish: `calories` | number \| null | dish.calories | Optional display. |
| Dish: `isAvailable` | boolean | Show/add only if true | Do not offer add for false. |
| Dish: `isStopped` | boolean | Hide or disable if true | Prefer hide. |
| **maxQty** | not in current API | — | If API adds per-item maxQty later, cap quantity in UI. |

### GET `/public/slots` ↔ UI

| API field | Type | v0 UI usage | Adaptation |
|-----------|------|-------------|------------|
| `id` | string | Slot selection, submit order | Required in POST body as `slotId`. |
| `name` | string | Fallback label | When startTime/endTime missing. |
| `startTime`, `endTime` | string \| null | Slot label "startTime – endTime" | Format for display; e.g. "12:00–13:00". |
| `priceModifier` | number | Badge +20 / -20 on slot | Show on slot button; apply to delivery in copy or backend. |
| `remaining` \| `remainingCapacity` | number \| undefined | Capacity indicator, disable when 0 | Replace v0 MAX_CAPACITY/CURRENT_ORDERS. Show "Осталось X мест"; if 0, disable slot and show "Нет мест". |
| `incentiveType`, `incentiveLabel` | optional | Optional badge/label | Show if present. |

### POST `/public/orders` body ↔ UI

| API field | Type | v0 / form source |
|-----------|------|-------------------|
| `cityId` | string | From menu/context (default city). |
| `slotId` | string | Selected slot id. |
| `deliveryDate` | string (YYYY-MM-DD) | From menu date or selected day. |
| `customerName` | string | Profile or checkout input. |
| `phone` | string | Auth / profile / input. |
| `address` | string | Checkout input. |
| `comment` | string optional | Checkout textarea. |
| `items` | `{ dishId, qty }[]` | Cart: lunchBox (soup/hot/salad → 1 each) + extras with quantity. |
| `applyBoxPricing` | boolean optional | true when cart has exactly 1 SOUP + 1 MAIN + 1 SALAD and boxPricing != null. |
| `companyId` \| `companySlug` | optional | From join/context if user in company. |

### POST `/public/orders` response ↔ UI

| API response | v0 / UI |
|--------------|---------|
| 201 `{ ok: true, orderId, currentStreak? }` | Redirect to `/checkout/success?orderId=...`; show orderId and optional streak message. |
| 400/409 `{ ok: false, error: { code, message } }` | See Error codes table. |

### Error codes ↔ UI error states

| API code | HTTP | UI action / message (Russian) |
|----------|------|-------------------------------|
| `MENU_NOT_FOUND` | 404 | "Меню на эту дату не опубликовано" + retry. |
| `MENU_NOT_AVAILABLE` | 400 | "Меню недоступно для выбранной даты и слота". |
| `SLOT_FULL` | 409 | "Лимит на этот слот исчерпан. Выберите другой слот." Disable slot, offer others. |
| `SLOT_FROZEN` | 400 | "Приём заказов на этот слот закрыт." Same UX as SLOT_FULL. |
| `DISH_NOT_AVAILABLE` | 400 | "Блюдо недоступно" + refresh menu / remove from cart. |
| `MIN_ORDER_NOT_MET` | 400 | "Минимальная сумма заказа — 300 ₽". |
| `BOX_PRICING_ERROR` | 400 | Show error.message. |
| `INVALID_BOX_COMPOSITION` | 400 | "Для бокса нужны суп, горячее и салат." |
| `INVALID_DELIVERY_DATE` | 400 | "Дата доставки в прошлом." |
| `VALIDATION_ERROR` | 400 | "Проверьте данные" + details if returned. |
| `NETWORK_ERROR` / `TIMEOUT` | — | Client-side: "Сервер недоступен" / "Превышено время ожидания" + retry. |

---

## Reuse plan

### Copy as-is (with path/import fixes only)

- **components/ui/** — button, card, input, label, badge, dialog, tabs, skeleton, etc. Copy into `apps/web/components/ui/`; fix `@/` to our alias; no API coupling.
- **lib/utils.ts** — cn() and similar; copy to `apps/web/lib/utils.ts`.
- **Layout structure** of menu-screen (header → countdown + capacity → lunch box → category tabs → menu section → sticky cart). Keep structure; swap data source and config.
- **Sticky cart** free-delivery progress bar (logic: progress = totalPrice / threshold; remaining = threshold - totalPrice). Keep component; threshold from config.
- **Lunch box builder** UX (3 slots, progress, complete state). Keep; feed from API menu categories and cart state derived from API.
- **DishCard** layout (image, name, description, weight, price, add/check). Keep; props from API dish shape via adapter.
- **Checkout** layout (summary, slots, address, comment, payment, total). Keep; slots and totals from API + config.

### Adapt (data + config, no structural change)

- **CountdownTimer**: Keep component; cutoff time from central config (e.g. 21:00). Optionally date from API menu date (tomorrow).
- **CapacityIndicator**: Keep UI; data from GET `/public/slots` (remaining, maxOrdersPerDay or remaining+total). Remove MAX_CAPACITY/CURRENT_ORDERS from menu-data.
- **CartContext**: Keep lunchBox + items structure. Feed from GET `/public/menu` (categories); cart state → order items as `{ dishId, qty }[]`; box price from `boxPricing.price` when applyBoxPricing; total from API pricing or same formula as backend (min order 300, box price when applicable).
- **MenuSection** / **CategoryTabs**: Data from API categories; category keys map SOUP→soup, MAIN→hot, SALAD→salad, EXTRA→extra. Labels: Супы, Горячее, Салаты, Дополнительно.
- **CheckoutScreen**: Slots from GET `/public/slots`; delivery fee and free delivery from config; submit → POST `/public/orders`; handle error codes above; success → redirect with orderId.
- **MenuHeader**: "Menu for {date}" from API `date`; locale/formatter for Russian.
- **Orders-screen**: Replace MOCK_ORDERS with GET `/me/orders`; map API status to display status; add repeat/rating when in scope.

### Discard / replace

- **lib/menu-data.ts** — Remove entirely. No TOMORROW_MENU, LUNCH_BOX_PRICE, FREE_DELIVERY_THRESHOLD, MAX_CAPACITY, CURRENT_ORDERS. Replace with API + central config.
- **Hardcoded DELIVERY_SLOTS** in checkout — Replace with GET `/public/slots`.
- **Hardcoded PAYMENT_METHODS** — Keep only Cash / SBP (our flow); remove card if not used.
- **v0 Dish type** (weight string, image, category lowercase) — Use API-shaped type in app; single adapter from API → component props.
- **English copy** — Replace with Russian (labels, buttons, errors, "Order closes in", "Spots left", etc.).

---

## Central domain config (single module)

Create **one** module (e.g. `apps/web/lib/domainConfig.ts` or `config/domain.ts`) and use everywhere:

```ts
// Example shape — implement in PR 1
export const DOMAIN = {
  ORDER_CLOSE_HOUR: 21,           // 21:00 cutoff
  FREE_DELIVERY_THRESHOLD: 650,  // ₽
  DEFAULT_DELIVERY_FEE: 50,      // ₽
  MIN_ORDER_TOTAL: 300,          // ₽
} as const
```

No magic numbers in components; no duplicate 650/21/300 in v0 or existing app.

---

## Phase 3 — Final PR plan (10–11 PRs)

Hard requirements applied: **one API entry point** (no publicApi + apiClient split for customer); **no legacy Menu/MenuItem types** in frontend; **domain constants in one module**; **menu UX "Tomorrow Board"** (30–40s ordering: clear categories, one-tap add, sticky cart, minimal steps).

| # | PR title | File scope | Risk | Acceptance |
|---|----------|------------|------|-------------|
| **1** | **chore(web): single API client + domain config** | `lib/api.ts` (or rename publicApi → api: getMenu, getSlots, getCities, getPromos, createOrder, getMe, getMeOrders, …; admin uses same base + auth). Remove or refactor `apiClient` to call shared base. Add `lib/domainConfig.ts`: ORDER_CLOSE_HOUR, FREE_DELIVERY_THRESHOLD, DEFAULT_DELIVERY_FEE, MIN_ORDER_TOTAL. | Medium | Single import for customer API; admin uses same base + Bearer. No references to legacy Menu/MenuItem types. All magic numbers for close time, delivery, min order in domainConfig. |
| **2** | **chore(web): v0 design tokens and UI primitives** | `app/globals.css`, `tailwind.config.*`: merge v0 CSS variables (or map to existing brand). Copy `components/ui/*` (button, card, input, label, badge, skeleton, tabs, dialog) into `apps/web/components/ui/`; fix paths. Add `lib/utils.ts` (cn). | Low | Theme applies; UI components render; no regression on existing pages. |
| **3** | **feat(web): menu page — Tomorrow Board (v0 layout + API)** | `app/menu/page.tsx`, new `components/menu/*`: MenuHeader, CountdownTimer (config), CapacityIndicator (from slots API), LunchBoxBuilder, CategoryTabs, MenuSection, DishCard, StickyCart; CartProvider. Data: GET `/public/menu` (MenuDay); GET `/public/slots`; domainConfig for threshold/countdown. Map categories SOUP/MAIN/SALAD/EXTRA → soup/hot/salad/extra. Filter isAvailable; hide isStopped. | Medium | Menu loads in 30–40s flow; categories and box from API only; no static menu; no legacy Menu types. Countdown and capacity from config + API. |
| **4** | **feat(web): checkout — slots from API, order submit, errors** | `app/checkout/page.tsx`, checkout form: slots from GET `/public/slots` (startTime–endTime, priceModifier, remaining); delivery fee from domainConfig; submit POST `/public/orders` (items from cart, applyBoxPricing when box complete); handle SLOT_FULL, SLOT_FROZEN, MIN_ORDER_NOT_MET, etc.; success → `/checkout/success?orderId=...`. | Medium | Checkout uses only API slots; order creates; error codes show Russian messages; success shows orderId. |
| **5** | **feat(web): checkout success + orderId/streak** | `app/checkout/success/page.tsx`: read orderId (and currentStreak if returned); Russian copy; link back to menu. | Low | Success page shows orderId and optional streak; no crash without query. |
| **6** | **feat(web): orders list + repeat from API** | `app/orders/page.tsx`: GET `/me/orders`; map to list; status labels; repeat → POST `/me/orders/:id/repeat`; draft/diff to checkout or cart. Optional: rating CTA and POST rating. | Low | Orders load; repeat opens checkout or cart with draft. |
| **7** | **feat(web): subscription + profile screens (v0 shell + API)** | `app/subscription/page.tsx`, `subscription/calendar`, `subscription/info`; profile: GET/PATCH `/me`, `/me/profile`. Use v0 subscribe-screen and profile-screen layout; wire to existing API; Russian copy. | Low | Subscription and profile use API; no hardcoded data. |
| **8** | **refactor(web): remove legacy menu and dual API usage** | Grep and remove any Menu/MenuItem type imports or references. Ensure all menu data flows from GET `/public/menu` response type only. Delete or refactor mock fixtures to use same response shape; no slot-scoped legacy menu. | Medium | Build passes; no references to legacy Menu/MenuItem; single API client used for menu/slots/orders. |
| **9** | **fix(web): Russian copy and error messages** | All v0-origin copy: "Order closes in" → "До закрытия заказов", "Spots left" → "Осталось мест", "Lunch Box" → "Бокс дня", etc. Error states from mapping table (Section above). | Low | All user-facing text Russian; error codes show correct messages. |
| **10** | **docs: QA and env for v0 integration** | `docs/qa-customer-flow.md`: menu → checkout → success; slot full/frozen; box pricing; min order. Env example: NEXT_PUBLIC_API_BASE_URL, domain constants if overridable via env. | Low | QA checklist and env documented. |
| **11** | **chore(web): PWA and manifest (optional)** | manifest, icons, theme; ensure menu/checkout work from home screen. | Low | PWA installable; no regression. |

---

**Status:** Phase 2.5 complete (v0 unpacked, inventory and mapping done). Phase 3 PR plan final (10–11 PRs). **Do not implement until instructed.**
