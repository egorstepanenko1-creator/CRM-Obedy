-- Add consent to SubscriptionLead (required for legal)
ALTER TABLE "SubscriptionLead" ADD COLUMN "consent" BOOLEAN NOT NULL DEFAULT true;
-- Remove default so new rows must provide consent
ALTER TABLE "SubscriptionLead" ALTER COLUMN "consent" DROP DEFAULT;
