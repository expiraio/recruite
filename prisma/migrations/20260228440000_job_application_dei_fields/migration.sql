-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN "diversity_consent_at" TIMESTAMP(3);
ALTER TABLE "job_applications" ADD COLUMN "gender" VARCHAR(50);
