-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN IF NOT EXISTS "screening_questions" JSONB;
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "screening_answers" JSONB;
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "screening_knockout" BOOLEAN NOT NULL DEFAULT false;
