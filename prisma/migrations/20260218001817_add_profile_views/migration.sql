-- CreateTable
CREATE TABLE "profile_views" (
    "id" TEXT NOT NULL,
    "candidate_profile_id" TEXT NOT NULL,
    "recruiter_profile_id" TEXT,
    "company_id" TEXT,
    "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_views_candidate_profile_id_idx" ON "profile_views"("candidate_profile_id");

-- CreateIndex
CREATE INDEX "profile_views_viewed_at_idx" ON "profile_views"("viewed_at");

-- CreateIndex
CREATE INDEX "profile_views_recruiter_profile_id_idx" ON "profile_views"("recruiter_profile_id");

-- CreateIndex
CREATE INDEX "profile_views_company_id_idx" ON "profile_views"("company_id");

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_candidate_profile_id_fkey" FOREIGN KEY ("candidate_profile_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_recruiter_profile_id_fkey" FOREIGN KEY ("recruiter_profile_id") REFERENCES "recruiter_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "recruiter_companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
