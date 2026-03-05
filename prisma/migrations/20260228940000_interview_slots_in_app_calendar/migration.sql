-- CreateTable
CREATE TABLE "interview_slots" (
    "id" TEXT NOT NULL,
    "recruiter_profile_id" TEXT NOT NULL,
    "job_offer_id" TEXT,
    "start_at" TIMESTAMP(3) NOT NULL,
    "end_at" TIMESTAMP(3) NOT NULL,
    "interview_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_slots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "interview_slots_interview_id_key" ON "interview_slots"("interview_id");

-- CreateIndex
CREATE INDEX "interview_slots_recruiter_profile_id_idx" ON "interview_slots"("recruiter_profile_id");

-- CreateIndex
CREATE INDEX "interview_slots_job_offer_id_idx" ON "interview_slots"("job_offer_id");

-- CreateIndex
CREATE INDEX "interview_slots_start_at_idx" ON "interview_slots"("start_at");

-- CreateIndex
CREATE INDEX "interview_slots_interview_id_idx" ON "interview_slots"("interview_id");

-- AddForeignKey
ALTER TABLE "interview_slots" ADD CONSTRAINT "interview_slots_recruiter_profile_id_fkey" FOREIGN KEY ("recruiter_profile_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_slots" ADD CONSTRAINT "interview_slots_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_slots" ADD CONSTRAINT "interview_slots_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "interviews"("id") ON DELETE SET NULL ON UPDATE CASCADE;
