-- CreateEnum
CREATE TYPE "RecruitmentCostType" AS ENUM ('board', 'agency', 'internal');

-- CreateTable
CREATE TABLE "recruitment_costs" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "type" "RecruitmentCostType" NOT NULL,
    "source" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recruitment_costs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recruitment_costs_job_offer_id_idx" ON "recruitment_costs"("job_offer_id");

-- CreateIndex
CREATE INDEX "recruitment_costs_created_at_idx" ON "recruitment_costs"("created_at");

-- AddForeignKey
ALTER TABLE "recruitment_costs" ADD CONSTRAINT "recruitment_costs_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
