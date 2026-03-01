-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "application_source" TEXT;
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "utm_source" TEXT;
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "utm_medium" TEXT;
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "utm_campaign" TEXT;
