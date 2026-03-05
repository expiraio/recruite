-- CreateEnum (idempotent)
DO $$ BEGIN
  CREATE TYPE "DevisStatus" AS ENUM ('draft', 'sent', 'accepted', 'rejected', 'expired');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "devis" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "client_name" TEXT NOT NULL,
    "client_email" TEXT,
    "client_company" TEXT,
    "subject" TEXT,
    "status" "DevisStatus" NOT NULL DEFAULT 'draft',
    "total_cents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "valid_until" DATE,
    "note" TEXT,
    "line_items" JSONB NOT NULL,
    "sent_at" TIMESTAMP(3),
    "accepted_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "devis_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "devis_recruiter_id_reference_key" ON "devis"("recruiter_id", "reference");
CREATE INDEX IF NOT EXISTS "devis_recruiter_id_idx" ON "devis"("recruiter_id");
CREATE INDEX IF NOT EXISTS "devis_status_idx" ON "devis"("status");
CREATE INDEX IF NOT EXISTS "devis_created_at_idx" ON "devis"("created_at");

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'devis_recruiter_id_fkey') THEN
    ALTER TABLE "devis" ADD CONSTRAINT "devis_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
