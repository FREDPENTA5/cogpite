-- Additive only: existing rows keep working.
ALTER TABLE "Workspace" ADD COLUMN "matchProfile" JSONB;
ALTER TABLE "SavedRfp" ADD COLUMN "stage" TEXT NOT NULL DEFAULT 'REVIEWING';
