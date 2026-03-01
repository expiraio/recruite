-- CreateTable
CREATE TABLE "team_members" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "bio" TEXT,
    "photo_url" TEXT,
    "is_manager" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "team_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_hire_missions" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "code_snippet" TEXT,
    "estimated_hours" INTEGER NOT NULL,
    "reward_cents" INTEGER NOT NULL,
    "deadline" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_hire_missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_hire_submissions" (
    "id" TEXT NOT NULL,
    "mission_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "content" TEXT,
    "recruiter_feedback" TEXT,
    "paid_at" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pre_hire_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "team_members_job_offer_id_idx" ON "team_members"("job_offer_id");

-- CreateIndex
CREATE INDEX "pre_hire_missions_job_offer_id_idx" ON "pre_hire_missions"("job_offer_id");

-- CreateIndex
CREATE INDEX "pre_hire_missions_status_idx" ON "pre_hire_missions"("status");

-- CreateIndex
CREATE INDEX "pre_hire_submissions_mission_id_idx" ON "pre_hire_submissions"("mission_id");

-- CreateIndex
CREATE INDEX "pre_hire_submissions_candidate_id_idx" ON "pre_hire_submissions"("candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "pre_hire_submissions_mission_id_candidate_id_key" ON "pre_hire_submissions"("mission_id", "candidate_id");

-- AddForeignKey
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_hire_missions" ADD CONSTRAINT "pre_hire_missions_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_hire_submissions" ADD CONSTRAINT "pre_hire_submissions_mission_id_fkey" FOREIGN KEY ("mission_id") REFERENCES "pre_hire_missions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_hire_submissions" ADD CONSTRAINT "pre_hire_submissions_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
