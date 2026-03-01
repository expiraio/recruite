-- CreateTable
CREATE TABLE "candidate_profile_versions" (
    "id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "candidate_profile_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "candidate_profile_versions_candidate_id_idx" ON "candidate_profile_versions"("candidate_id");

-- CreateIndex
CREATE INDEX "candidate_profile_versions_created_at_idx" ON "candidate_profile_versions"("created_at");

-- AddForeignKey
ALTER TABLE "candidate_profile_versions" ADD CONSTRAINT "candidate_profile_versions_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
