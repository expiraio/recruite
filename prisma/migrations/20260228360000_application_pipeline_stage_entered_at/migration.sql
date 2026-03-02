-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN "pipeline_stage_entered_at" TIMESTAMP(3);

-- Backfill: set pipeline_stage_entered_at = created_at for existing rows (stale logic will use this)
UPDATE "job_applications" SET "pipeline_stage_entered_at" = "created_at" WHERE "pipeline_stage_entered_at" IS NULL;
