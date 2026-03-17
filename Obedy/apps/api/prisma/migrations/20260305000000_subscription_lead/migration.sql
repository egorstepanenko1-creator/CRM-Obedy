-- CreateTable
CREATE TABLE "SubscriptionLead" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionLead_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SubscriptionLead_createdAt_idx" ON "SubscriptionLead"("createdAt");
