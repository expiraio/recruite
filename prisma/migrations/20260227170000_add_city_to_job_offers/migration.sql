-- AlterTable
ALTER TABLE "job_offers" ADD COLUMN "city" TEXT;

-- CreateIndex
CREATE INDEX "job_offers_city_idx" ON "job_offers"("city");
