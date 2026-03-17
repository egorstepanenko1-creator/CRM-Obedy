-- CreateEnum ProductionRunStatus
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProductionRunStatus') THEN
    CREATE TYPE "ProductionRunStatus" AS ENUM ('OPEN', 'FROZEN', 'DONE');
  END IF;
END$$;

-- CreateTable ProductionRun
CREATE TABLE IF NOT EXISTS "ProductionRun" (
    "id" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "deliverySlotId" TEXT NOT NULL,
    "status" "ProductionRunStatus" NOT NULL DEFAULT 'OPEN',
    "frozenAt" TIMESTAMP(3),

    CONSTRAINT "ProductionRun_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ProductionRun_cityId_date_deliverySlotId_key"
  ON "ProductionRun"("cityId", "date", "deliverySlotId");

CREATE INDEX IF NOT EXISTS "ProductionRun_cityId_date_idx"
  ON "ProductionRun"("cityId", "date");

ALTER TABLE "ProductionRun"
  ADD CONSTRAINT "ProductionRun_cityId_fkey"
  FOREIGN KEY ("cityId") REFERENCES "City"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProductionRun"
  ADD CONSTRAINT "ProductionRun_deliverySlotId_fkey"
  FOREIGN KEY ("deliverySlotId") REFERENCES "DeliverySlot"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

