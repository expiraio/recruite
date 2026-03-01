-- AlterTable
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "interests" TEXT[] DEFAULT ARRAY[]::TEXT[];
