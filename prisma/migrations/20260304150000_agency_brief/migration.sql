-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN IF NOT EXISTS "agency_brief" TEXT;
ALTER TABLE "job_offers" ADD COLUMN IF NOT EXISTS "agency_brief_deadline" DATE;
