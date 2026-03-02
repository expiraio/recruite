-- CreateEnum
CREATE TYPE "ScorecardRating" AS ENUM ('strong_yes', 'yes', 'no', 'strong_no');

-- CreateTable
CREATE TABLE IF NOT EXISTS "scorecard_criteria" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "scorecard_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "scorecard_evaluations" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "criterion_id" TEXT NOT NULL,
    "evaluator_user_id" TEXT NOT NULL,
    "rating" "ScorecardRating" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scorecard_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "scorecard_criteria_job_offer_id_idx" ON "scorecard_criteria"("job_offer_id");
CREATE UNIQUE INDEX IF NOT EXISTS "scorecard_evaluations_application_id_criterion_id_key" ON "scorecard_evaluations"("application_id", "criterion_id");
CREATE INDEX IF NOT EXISTS "scorecard_evaluations_application_id_idx" ON "scorecard_evaluations"("application_id");
CREATE INDEX IF NOT EXISTS "scorecard_evaluations_criterion_id_idx" ON "scorecard_evaluations"("criterion_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "scorecard_criteria" ADD CONSTRAINT "scorecard_criteria_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "scorecard_evaluations" ADD CONSTRAINT "scorecard_evaluations_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "scorecard_evaluations" ADD CONSTRAINT "scorecard_evaluations_criterion_id_fkey" FOREIGN KEY ("criterion_id") REFERENCES "scorecard_criteria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
