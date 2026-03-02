-- CreateTable
CREATE TABLE IF NOT EXISTS "application_drafts" (
    "id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "application_drafts_candidate_id_job_offer_id_key" ON "application_drafts"("candidate_id", "job_offer_id");
CREATE INDEX IF NOT EXISTS "application_drafts_candidate_id_idx" ON "application_drafts"("candidate_id");
CREATE INDEX IF NOT EXISTS "application_drafts_job_offer_id_idx" ON "application_drafts"("job_offer_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "application_drafts" ADD CONSTRAINT "application_drafts_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "application_drafts" ADD CONSTRAINT "application_drafts_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
