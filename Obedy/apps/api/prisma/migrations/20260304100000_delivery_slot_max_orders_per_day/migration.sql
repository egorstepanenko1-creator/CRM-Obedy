-- Add maxOrdersPerDay to DeliverySlot for capacity control (nullable = no limit)
ALTER TABLE "DeliverySlot" ADD COLUMN "maxOrdersPerDay" INTEGER;
