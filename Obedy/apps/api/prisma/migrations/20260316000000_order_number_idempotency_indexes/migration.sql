-- Order number for display "Заказ №1042" (backend fills via sequence per city or global)
ALTER TABLE "Order" ADD COLUMN "orderNumber" INTEGER;

-- Idempotency keys for POST /public/orders (TTL 24-72h enforced in app layer)
CREATE TABLE "IdempotencyKey" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdempotencyKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "IdempotencyKey_key_key" ON "IdempotencyKey"("key");
CREATE INDEX "IdempotencyKey_orderId_idx" ON "IdempotencyKey"("orderId");
CREATE INDEX "IdempotencyKey_createdAt_idx" ON "IdempotencyKey"("createdAt");

ALTER TABLE "IdempotencyKey" ADD CONSTRAINT "IdempotencyKey_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Indexes for contract: kitchen plan, slot remaining, admin orders list
-- (city_id, delivery_date, slot_id, status) for admin/orders and kitchen aggregation
CREATE INDEX "Order_cityId_deliveryDate_deliverySlotId_status_idx"
    ON "Order"("cityId", "deliveryDate", "deliverySlotId", "status");

-- (slot_id, delivery_date, status) for remaining count per slot
CREATE INDEX "Order_deliverySlotId_deliveryDate_status_idx"
    ON "Order"("deliverySlotId", "deliveryDate", "status");

-- (created_at DESC) for orders list
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt" DESC);

-- order_items(order_id) already exists as OrderItem_orderId_idx
