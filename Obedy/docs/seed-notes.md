# Seed idempotency

- **Dish** is upserted by `slug` (unique). Running `npm run seed` multiple times does not create duplicate dishes.
- **MenuItem** is upserted by `(menuId, dishId)`. No duplicate items per menu.
- **Menu** is upserted by `(cityId, deliverySlotId, date)`.

## Verify idempotency

1. Run migration (if not applied): `cd apps/api && npx prisma migrate deploy`
2. Run seed 3 times:
   ```bash
   npm run seed
   npm run seed
   npm run seed
   ```
3. Check counts (e.g. in Prisma Studio or DB): `Dish` should be 7, `MenuItem` count stable (7 × number of menus). No increase on repeated runs.

## First-time migration (Dish.slug)

If you have existing `Dish` rows without `slug`, migration `20260304000000_dish_slug` backfills `slug = id`. After that, seed uses stable slugs (e.g. `solyanka-otbornaya`) for upsert.
