-- CreateTable
CREATE TABLE IF NOT EXISTS "candidate_nps" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "candidate_nps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "candidate_nps_application_id_key" ON "candidate_nps"("application_id");
CREATE INDEX IF NOT EXISTS "candidate_nps_candidate_id_idx" ON "candidate_nps"("candidate_id");
CREATE INDEX IF NOT EXISTS "candidate_nps_application_id_idx" ON "candidate_nps"("application_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "candidate_nps" ADD CONSTRAINT "candidate_nps_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "candidate_nps" ADD CONSTRAINT "candidate_nps_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
