-- Affiliate system: table affiliates + user.affiliate_id
CREATE TABLE IF NOT EXISTS "affiliates" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "notes" TEXT,
  "commission_rate_cents" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "affiliates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "affiliates_code_key" ON "affiliates"("code");
CREATE INDEX IF NOT EXISTS "affiliates_code_idx" ON "affiliates"("code");
CREATE INDEX IF NOT EXISTS "affiliates_status_idx" ON "affiliates"("status");

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "affiliate_id" TEXT;

ALTER TABLE "users" ADD CONSTRAINT "users_affiliate_id_fkey"
  FOREIGN KEY ("affiliate_id") REFERENCES "affiliates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "users_affiliate_id_idx" ON "users"("affiliate_id");
