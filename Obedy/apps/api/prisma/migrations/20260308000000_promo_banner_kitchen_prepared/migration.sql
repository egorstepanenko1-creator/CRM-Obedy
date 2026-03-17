-- CreateTable PromoBanner
CREATE TABLE "PromoBanner" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "linkUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoBanner_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PromoBanner_isActive_startDate_endDate_idx" ON "PromoBanner"("isActive", "startDate", "endDate");
CREATE INDEX "PromoBanner_position_idx" ON "PromoBanner"("position");

-- CreateTable KitchenPrepared
CREATE TABLE "KitchenPrepared" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "dishId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "preparedQty" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitchenPrepared_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "KitchenPrepared_cityId_dishId_date_key" ON "KitchenPrepared"("cityId", "dishId", "date");
CREATE INDEX "KitchenPrepared_cityId_date_idx" ON "KitchenPrepared"("cityId", "date");

ALTER TABLE "KitchenPrepared" ADD CONSTRAINT "KitchenPrepared_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "KitchenPrepared" ADD CONSTRAINT "KitchenPrepared_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish"("id") ON DELETE CASCADE ON UPDATE CASCADE;
