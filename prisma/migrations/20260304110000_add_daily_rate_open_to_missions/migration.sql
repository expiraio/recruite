-- AlterTable
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "daily_rate_min" INTEGER;
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "daily_rate_max" INTEGER;
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "open_to_missions" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "open_to_missions_note" TEXT;
