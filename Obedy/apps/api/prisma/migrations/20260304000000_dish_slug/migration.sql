-- Add slug to Dish for idempotent seed (unique stable key)
ALTER TABLE "Dish" ADD COLUMN "slug" TEXT;

-- Backfill existing rows: use id as slug so existing data stays valid
UPDATE "Dish" SET "slug" = "id" WHERE "slug" IS NULL;

ALTER TABLE "Dish" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Dish_slug_key" ON "Dish"("slug");
CREATE INDEX "Dish_slug_idx" ON "Dish"("slug");
