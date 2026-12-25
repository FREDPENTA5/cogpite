CREATE TABLE IF NOT EXISTS "FeatureFlag" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "onFor" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "offFor" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
);

ALTER TABLE "FeatureFlag" ENABLE ROW LEVEL SECURITY;

INSERT INTO "FeatureFlag" ("key") VALUES ('lock-unpaid'), ('local-scout-200k')
ON CONFLICT ("key") DO NOTHING;
