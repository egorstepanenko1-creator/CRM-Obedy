-- CreateTable: MenuDay (daily menu per city)
CREATE TABLE "MenuDay" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable: MenuDayItem (dish on menu day with price and availability)
CREATE TABLE "MenuDayItem" (
    "id" TEXT NOT NULL,
    "menuDayId" TEXT NOT NULL,
    "dishId" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "maxQty" INTEGER,

    CONSTRAINT "MenuDayItem_pkey" PRIMARY KEY ("id")
);

-- Unique and indexes
CREATE UNIQUE INDEX "MenuDay_cityId_date_key" ON "MenuDay"("cityId", "date");
CREATE INDEX "MenuDay_cityId_idx" ON "MenuDay"("cityId");
CREATE INDEX "MenuDay_date_idx" ON "MenuDay"("date");

CREATE UNIQUE INDEX "MenuDayItem_menuDayId_dishId_key" ON "MenuDayItem"("menuDayId", "dishId");
CREATE INDEX "MenuDayItem_menuDayId_idx" ON "MenuDayItem"("menuDayId");
CREATE INDEX "MenuDayItem_dishId_idx" ON "MenuDayItem"("dishId");

-- FKs
ALTER TABLE "MenuDay" ADD CONSTRAINT "MenuDay_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MenuDayItem" ADD CONSTRAINT "MenuDayItem_menuDayId_fkey" FOREIGN KEY ("menuDayId") REFERENCES "MenuDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MenuDayItem" ADD CONSTRAINT "MenuDayItem_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
