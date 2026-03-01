-- CreateEnum
CREATE TYPE "WorkStyle" AS ENUM ('solo', 'team', 'balanced');

-- CreateEnum
CREATE TYPE "WorkEnvironment" AS ENUM ('startup', 'structured', 'balanced');

-- CreateEnum
CREATE TYPE "AutonomyNeed" AS ENUM ('high', 'low', 'balanced');

-- CreateEnum
CREATE TYPE "WorkPace" AS ENUM ('deep', 'fast', 'balanced');

-- AlterTable
ALTER TABLE "candidate_profiles" ADD COLUMN     "autonomy_need" "AutonomyNeed",
ADD COLUMN     "work_context_completed_at" TIMESTAMP(3),
ADD COLUMN     "work_environment" "WorkEnvironment",
ADD COLUMN     "work_pace" "WorkPace",
ADD COLUMN     "work_style" "WorkStyle";

-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN     "autonomy_need" "AutonomyNeed",
ADD COLUMN     "work_environment" "WorkEnvironment",
ADD COLUMN     "work_pace" "WorkPace",
ADD COLUMN     "work_style" "WorkStyle";
