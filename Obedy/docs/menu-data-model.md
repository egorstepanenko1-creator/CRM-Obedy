# Menu data model and kitchen workflow

## PART 1 — Menu data model

**Entities:**

- **Dish** — global catalog (name, category, default price, calories, photoUrl, isActive). Unchanged.
- **MenuDay** — one per city per date. Represents "the menu for this day" for public API and pricing.
- **MenuDayItem** — link between MenuDay and Dish with:
  - `menuDayId`, `dishId`
  - `price` (dynamic price for that day)
  - `position` (sort order)
  - `isAvailable` (enable/disable without deleting)
  - `maxQty` (optional limit)
- **Order** / **OrderItem** — unchanged. OrderItem still references `dishId`; `priceSnapshot` is taken from MenuDayItem (or Dish) at order creation.

**Legacy:** `Menu` (cityId + deliverySlotId + date) and `MenuItem` remain for backward compatibility. Public API and create order prefer MenuDay when present; otherwise they fall back to Menu.

---

## PART 2 — Public menu API

`GET /public/menu?cityId=&slotId=&date=YYYY-MM-DD`:

- Tries **MenuDay** for (cityId, date). If found, returns dishes from **MenuDayItem** + Dish:
  - `id`, `name`, `category`, `price` (from MenuDayItem), `imageUrl` (Dish.photoUrl), `calories` (Dish.calories), etc.
  - Grouped by category (SOUP, MAIN, SALAD, EXTRA).
- If no MenuDay, falls back to **Menu** (cityId + slotId + date) and returns the same shape (price from Dish).

---

## PART 3 — Production board

`GET /admin/orders-kitchen?cityId=&slotId=&date=`:

- Loads orders for (cityId, slotId, date) with status NEW/CONFIRMED.
- Aggregates **OrderItem** by dishId: `SUM(quantity)` = **Ordered**.
- If **MenuDay** exists for (cityId, date), rows follow MenuDay items (ordered = 0 for dishes with no orders).
- **Prepared** and **Remaining** are as in UI: Prepared = 0 (manual later), Remaining = Ordered − Prepared.

---

## PART 4 — Menu editor (admin)

- **GET /admin/menu-day?cityId=&date=** — returns or creates MenuDay for (cityId, date). If created, all active dishes are added as MenuDayItems with Dish default price. Response includes items grouped by category.
- **PATCH /admin/menu-day/items/:id** — body: `{ isAvailable?, price?, position?, maxQty? }`. Updates a single MenuDayItem.

**UI:** `/admin/menu-day` — choose city and date, edit price / position / isAvailable per item, Save per row.

---

## PART 5 — Data migration and seed

- **Migration:** `20260307000000_menu_day_and_items` adds tables `MenuDay` and `MenuDayItem`.
- **Seed:** For the seeded city, creates **MenuDay** for today and tomorrow and one **MenuDayItem** per active dish (price from Dish, position by order). Existing **Menu** / **MenuItem** seed is unchanged.

No automatic backfill from existing Menu to MenuDay; run seed to get MenuDay for today/tomorrow, or use the admin menu-day page (GET creates MenuDay when missing).

---

## PART 6 — Non-breaking behaviour

- Existing **Order** and **OrderItem** unchanged; OrderItem still has `dishId`, `priceSnapshot`, etc.
- **createPublicOrder** uses MenuDay when present (price from MenuDayItem), else uses Menu (price from Dish). OrderItem.priceSnapshot is set from the chosen source.
- Public menu response shape is unchanged (categories, id, name, category, price, imageUrl, calories).

---

## PART 7 — Future compatibility

- **Kitchen:** Model is ready for multiple kitchens (e.g. Kitchen linked to City; MenuDay could later be scoped by kitchenId if needed).
- **Subscription:** MenuDay is the right place to drive “menu for date” for subscription plans.
- **Analytics:** MenuDayItem gives per-day price and availability for reporting.
- **Inventory:** Recipe/Ingredient and Dish are in place; MenuDayItem can later drive required quantities per day.
