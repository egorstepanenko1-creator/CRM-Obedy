-- CreateEnum
CREATE TYPE "DevicePlatform" AS ENUM ('IOS', 'ANDROID', 'WEB');

-- CreateEnum
CREATE TYPE "UserSegmentType" AS ENUM ('NEW_USER', 'ACTIVE_USER', 'STREAK_USER', 'LOST_USER', 'SUBSCRIPTION_USER', 'OFFICE_CLIENT');

-- CreateEnum
CREATE TYPE "MarketingEventType" AS ENUM ('PUSH', 'POST', 'MESSAGE');

-- CreateTable
CREATE TABLE "DeviceToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "phone" TEXT NOT NULL,
    "platform" "DevicePlatform" NOT NULL,
    "token" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeviceToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSegment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "segment" "UserSegmentType" NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketingEvent" (
    "id" TEXT NOT NULL,
    "type" "MarketingEventType" NOT NULL,
    "templateCode" TEXT,
    "usersTargeted" INTEGER NOT NULL DEFAULT 0,
    "ordersGenerated" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarketingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPrice" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'kg',
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuPlan" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuPlan_pkey" PRIMARY KEY ("id")
);

-- AlterTable: add menuPlanId to MenuPlanDay (nullable)
ALTER TABLE "MenuPlanDay" ADD COLUMN "menuPlanId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "DeviceToken_platform_token_key" ON "DeviceToken"("platform", "token");
CREATE INDEX "DeviceToken_userId_idx" ON "DeviceToken"("userId");
CREATE INDEX "DeviceToken_phone_idx" ON "DeviceToken"("phone");
CREATE INDEX "DeviceToken_isActive_idx" ON "DeviceToken"("isActive");

CREATE UNIQUE INDEX "UserSegment_userId_key" ON "UserSegment"("userId");
CREATE INDEX "UserSegment_segment_idx" ON "UserSegment"("segment");
CREATE INDEX "UserSegment_updatedAt_idx" ON "UserSegment"("updatedAt");

CREATE INDEX "MarketingEvent_type_idx" ON "MarketingEvent"("type");
CREATE INDEX "MarketingEvent_createdAt_idx" ON "MarketingEvent"("createdAt");

CREATE INDEX "SupplierPrice_supplierId_idx" ON "SupplierPrice"("supplierId");
CREATE INDEX "SupplierPrice_ingredientId_idx" ON "SupplierPrice"("ingredientId");
CREATE INDEX "SupplierPrice_date_idx" ON "SupplierPrice"("date");
CREATE UNIQUE INDEX "SupplierPrice_supplierId_ingredientId_date_key" ON "SupplierPrice"("supplierId", "ingredientId", "date");

CREATE INDEX "MenuPlan_cityId_idx" ON "MenuPlan"("cityId");
CREATE INDEX "MenuPlan_startDate_endDate_idx" ON "MenuPlan"("startDate", "endDate");

-- AddForeignKey DeviceToken -> User
ALTER TABLE "DeviceToken" ADD CONSTRAINT "DeviceToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey UserSegment -> User
ALTER TABLE "UserSegment" ADD CONSTRAINT "UserSegment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey SupplierPrice -> Supplier, Ingredient
ALTER TABLE "SupplierPrice" ADD CONSTRAINT "SupplierPrice_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupplierPrice" ADD CONSTRAINT "SupplierPrice_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey MenuPlan -> City
ALTER TABLE "MenuPlan" ADD CONSTRAINT "MenuPlan_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey MenuPlanDay -> MenuPlan (optional)
ALTER TABLE "MenuPlanDay" ADD CONSTRAINT "MenuPlanDay_menuPlanId_fkey" FOREIGN KEY ("menuPlanId") REFERENCES "MenuPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "MenuPlanDay_menuPlanId_idx" ON "MenuPlanDay"("menuPlanId");

-- MenuDay: optional link to MenuPlanDay
ALTER TABLE "MenuDay" ADD COLUMN "menuPlanDayId" TEXT;
CREATE INDEX "MenuDay_menuPlanDayId_idx" ON "MenuDay"("menuPlanDayId");
ALTER TABLE "MenuDay" ADD CONSTRAINT "MenuDay_menuPlanDayId_fkey" FOREIGN KEY ("menuPlanDayId") REFERENCES "MenuPlanDay"("id") ON DELETE SET NULL ON UPDATE CASCADE;
