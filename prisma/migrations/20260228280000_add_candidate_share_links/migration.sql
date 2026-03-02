-- CreateTable
CREATE TABLE IF NOT EXISTS "candidate_share_links" (
    "id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "application_id" TEXT,
    "created_by_recruiter_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "candidate_share_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "candidate_share_links_token_key" ON "candidate_share_links"("token");
CREATE INDEX IF NOT EXISTS "candidate_share_links_candidate_id_idx" ON "candidate_share_links"("candidate_id");
CREATE INDEX IF NOT EXISTS "candidate_share_links_token_idx" ON "candidate_share_links"("token");
CREATE INDEX IF NOT EXISTS "candidate_share_links_expires_at_idx" ON "candidate_share_links"("expires_at");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "candidate_share_links" ADD CONSTRAINT "candidate_share_links_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "candidate_share_links" ADD CONSTRAINT "candidate_share_links_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "candidate_share_links" ADD CONSTRAINT "candidate_share_links_created_by_recruiter_id_fkey" FOREIGN KEY ("created_by_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
