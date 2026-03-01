-- CreateEnum
CREATE TYPE "SeniorityLevel" AS ENUM ('internship', 'entry', 'associate', 'mid_senior', 'director', 'executive');

-- AlterTable
ALTER TABLE "candidate_profiles" ADD COLUMN     "seniority" "SeniorityLevel";

-- CreateIndex
CREATE INDEX "candidate_profiles_seniority_idx" ON "candidate_profiles"("seniority");
