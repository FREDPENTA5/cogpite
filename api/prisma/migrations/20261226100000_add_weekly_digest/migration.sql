ALTER TABLE "DigestSubscriber"
  ADD COLUMN IF NOT EXISTS "unsubscribeToken" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  ADD COLUMN IF NOT EXISTS "unsubscribedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastSentAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "DigestSubscriber_unsubscribeToken_key" ON "DigestSubscriber"("unsubscribeToken");

INSERT INTO "FeatureFlag" ("key") VALUES ('weekly-digest') ON CONFLICT ("key") DO NOTHING;
