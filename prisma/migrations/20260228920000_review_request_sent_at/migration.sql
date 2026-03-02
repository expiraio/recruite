-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "review_request_sent_at" TIMESTAMP(3);
