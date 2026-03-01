-- CreateTable
CREATE TABLE "recruiter_search_logs" (
    "id" TEXT NOT NULL,
    "recruiter_profile_id" TEXT NOT NULL,
    "company_id" TEXT,
    "filters" JSONB NOT NULL,
    "result_count" INTEGER NOT NULL,
    "searched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recruiter_search_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recruiter_search_logs_recruiter_profile_id_idx" ON "recruiter_search_logs"("recruiter_profile_id");

-- CreateIndex
CREATE INDEX "recruiter_search_logs_searched_at_idx" ON "recruiter_search_logs"("searched_at");

-- CreateIndex
CREATE INDEX "recruiter_search_logs_company_id_idx" ON "recruiter_search_logs"("company_id");

-- AddForeignKey
ALTER TABLE "recruiter_search_logs" ADD CONSTRAINT "recruiter_search_logs_recruiter_profile_id_fkey" FOREIGN KEY ("recruiter_profile_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_search_logs" ADD CONSTRAINT "recruiter_search_logs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "recruiter_companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
