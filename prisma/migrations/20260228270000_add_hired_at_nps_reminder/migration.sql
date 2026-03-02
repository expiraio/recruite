-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "hired_at" TIMESTAMP(3);
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "nps_reminder_sent_at" TIMESTAMP(3);
