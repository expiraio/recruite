-- AlterTable
ALTER TABLE "saved_searches" ADD COLUMN     "alert_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "alert_frequency" TEXT,
ADD COLUMN     "last_alert_at" TIMESTAMP(3),
ADD COLUMN     "last_alert_candidate_ids" JSONB;
