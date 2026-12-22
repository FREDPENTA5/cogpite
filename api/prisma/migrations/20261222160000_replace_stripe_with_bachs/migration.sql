-- Rename Stripe billing columns to Bachs on Workspace
ALTER TABLE "Workspace" RENAME COLUMN "stripeCustomerId" TO "bachsCustomerId";
ALTER TABLE "Workspace" RENAME COLUMN "stripeSubscriptionId" TO "bachsSubscriptionId";

ALTER INDEX IF EXISTS "Workspace_stripeCustomerId_key" RENAME TO "Workspace_bachsCustomerId_key";
ALTER INDEX IF EXISTS "Workspace_stripeSubscriptionId_key" RENAME TO "Workspace_bachsSubscriptionId_key";
