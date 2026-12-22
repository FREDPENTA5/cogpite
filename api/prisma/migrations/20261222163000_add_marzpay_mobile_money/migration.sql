-- Add MarzPay Mobile Money billing support
CREATE TYPE "MobileMoneyPaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

ALTER TABLE "Workspace"
  ADD COLUMN IF NOT EXISTS "billingProvider" TEXT,
  ADD COLUMN IF NOT EXISTS "planExpiresAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "MobileMoneyPayment" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "plan" "PlanTier" NOT NULL,
  "amountUgx" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'UGX',
  "phoneNumber" TEXT NOT NULL,
  "provider" TEXT,
  "reference" TEXT NOT NULL,
  "transactionUuid" TEXT,
  "providerReference" TEXT,
  "status" "MobileMoneyPaymentStatus" NOT NULL DEFAULT 'PENDING',
  "failureReason" TEXT,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MobileMoneyPayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MobileMoneyPayment_reference_key" ON "MobileMoneyPayment"("reference");
CREATE UNIQUE INDEX IF NOT EXISTS "MobileMoneyPayment_transactionUuid_key" ON "MobileMoneyPayment"("transactionUuid");
CREATE INDEX IF NOT EXISTS "MobileMoneyPayment_workspaceId_idx" ON "MobileMoneyPayment"("workspaceId");
CREATE INDEX IF NOT EXISTS "MobileMoneyPayment_status_idx" ON "MobileMoneyPayment"("status");

ALTER TABLE "MobileMoneyPayment"
  ADD CONSTRAINT "MobileMoneyPayment_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
