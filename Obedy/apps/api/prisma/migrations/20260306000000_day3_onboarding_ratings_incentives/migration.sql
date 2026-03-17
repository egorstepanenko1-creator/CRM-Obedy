-- AlterTable
ALTER TABLE "CustomerProfile" ADD COLUMN "defaultAddress" TEXT;

-- CreateEnum
CREATE TYPE "SlotIncentiveType" AS ENUM ('NONE', 'FREE_DELIVERY', 'BONUS');

-- AlterTable
ALTER TABLE "DeliverySlot" ADD COLUMN "incentiveType" "SlotIncentiveType" NOT NULL DEFAULT 'NONE',
ADD COLUMN "incentiveLabel" TEXT;

-- CreateTable
CREATE TABLE "OnboardingQuiz" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "goal" TEXT,
    "preferences" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnboardingQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DishPreferenceEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "cityId" TEXT NOT NULL,
    "leftDishId" TEXT NOT NULL,
    "rightDishId" TEXT NOT NULL,
    "chosenDishId" TEXT NOT NULL,
    "context" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DishPreferenceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderRating" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kitchenStars" INTEGER NOT NULL,
    "deliveryStars" INTEGER NOT NULL,
    "menuStars" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderRating_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OnboardingQuiz_userId_key" ON "OnboardingQuiz"("userId");

-- CreateIndex
CREATE INDEX "OnboardingQuiz_userId_idx" ON "OnboardingQuiz"("userId");

-- CreateIndex
CREATE INDEX "DishPreferenceEvent_userId_idx" ON "DishPreferenceEvent"("userId");

-- CreateIndex
CREATE INDEX "DishPreferenceEvent_cityId_idx" ON "DishPreferenceEvent"("cityId");

-- CreateIndex
CREATE INDEX "DishPreferenceEvent_chosenDishId_idx" ON "DishPreferenceEvent"("chosenDishId");

-- CreateIndex
CREATE INDEX "DishPreferenceEvent_createdAt_idx" ON "DishPreferenceEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderRating_orderId_key" ON "OrderRating"("orderId");

-- CreateIndex
CREATE INDEX "OrderRating_orderId_idx" ON "OrderRating"("orderId");

-- AddForeignKey
ALTER TABLE "OrderRating" ADD CONSTRAINT "OrderRating_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
