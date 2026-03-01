-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN     "pipeline_stage" TEXT;

-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN     "benefits" TEXT,
ADD COLUMN     "salary_max" INTEGER,
ADD COLUMN     "salary_min" INTEGER;
