-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN IF NOT EXISTS "pipeline_stages" JSONB;
