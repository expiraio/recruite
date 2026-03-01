-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN     "blind_mode" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "identity_revealed_at" TIMESTAMP(3),
ADD COLUMN     "interest_expressed_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "salary_contributions" (
    "id" TEXT NOT NULL,
    "job_title" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "seniority" TEXT NOT NULL,
    "salary_min" INTEGER NOT NULL,
    "salary_max" INTEGER NOT NULL,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salary_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "salary_contributions_job_title_location_seniority_idx" ON "salary_contributions"("job_title", "location", "seniority");
