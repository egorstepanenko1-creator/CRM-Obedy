# Frontend UX Checklist

## Running the app

- **With mock data (API not required):**
  ```bash
  NEXT_PUBLIC_USE_MOCK=true npm run dev:web
  ```
  Or from monorepo root: `cd apps/web && NEXT_PUBLIC_USE_MOCK=true npm run dev`

- **With real API:** задайте `NEXT_PUBLIC_API_BASE_URL` (для локальной разработки — URL вашего API, например `http://localhost:4000`).
  ```bash
  NEXT_PUBLIC_USE_MOCK=false NEXT_PUBLIC_API_BASE_URL=<URL_API> npm run dev:web
  ```
  В коде нет хардкода localhost; ссылки VK и телефон берутся из `NEXT_PUBLIC_VK_URL` и `NEXT_PUBLIC_PHONE`. Город/слот по умолчанию — из `NEXT_PUBLIC_DEFAULT_CITY_SLUG`, `NEXT_PUBLIC_DEFAULT_SLOT_NAME_TODAY`, `NEXT_PUBLIC_DEFAULT_SLOT_NAME_TOMORROW`.

## Customer journey (production-grade)

- [ ] **Menu** — Segmented: Today / Tomorrow / Subscription. Category sections: Soup, Main, Salad, Extras. Dish cards: name, grams, price, short description. Max 1 per soup/main/salad; extras quantity. Sticky cart bar: count, total, “Checkout”. Box price hint when soup+main+salad selected. Min order 300 ₽ hint.
- [ ] **Checkout** — Order summary, link back to menu. Form: name, phone, address, comment. Apply box pricing checkbox (auto when eligible). Submit → friendly errors (min order, slot full, validation). Success → redirect to /checkout/success.
- [ ] **Orders** — Login (phone/code) if no token. List with status badge, total, items. “Repeat last” and “Repeat” per order. PARTIAL repeat: show removed + suggestions + link to checkout with meta.
- [ ] **Loading** — Skeletons for menu and lists; no blank flash.
- [ ] **Empty states** — “Menu not published”, “No orders yet” with clear copy.
- [ ] **Error states** — “API unreachable” vs “menu not published”. Actions: Retry, Go to VK, Call us.

## Admin journey

- [ ] **Login** — Phone + code, role gate.
- [ ] **Orders** — Filters: date, slot, status. Status actions, cancel. Compact readable table.
- [ ] **Kitchen** — Aggregated list, print view (window.print).
- [ ] **Companies** — List + detail.
- [ ] **Customers** — Sleeping filters, tags, n8n emit.
- [ ] **Conversations** — List + detail + operator reply.
- [ ] **Analytics / Campaigns** — 4 KPI cards.

## Quality bar

- [ ] Works fully in MOCK mode (no backend).
- [ ] Works with real API when `NEXT_PUBLIC_API_BASE_URL` is correct.
- [ ] No hardcoded localhost in client code (use env).
- [ ] No secrets in client bundle.
- [ ] Mobile-first, responsive, PWA.
- [ ] Keyboard focus and readable contrast (a11y).
