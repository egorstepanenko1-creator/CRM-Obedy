-- AlterTable DeliverySlot: add priceModifier
ALTER TABLE "DeliverySlot" ADD COLUMN IF NOT EXISTS "priceModifier" INTEGER NOT NULL DEFAULT 0;

-- AlterTable MenuDayItem: add isStopped
ALTER TABLE "MenuDayItem" ADD COLUMN IF NOT EXISTS "isStopped" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable CustomerStreak
CREATE TABLE IF NOT EXISTS "CustomerStreak" (
    "userId" TEXT NOT NULL,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "lastOrderDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerStreak_pkey" PRIMARY KEY ("userId")
);

CREATE INDEX IF NOT EXISTS "CustomerStreak_lastOrderDate_idx" ON "CustomerStreak"("lastOrderDate");

ALTER TABLE "CustomerStreak" ADD CONSTRAINT "CustomerStreak_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
