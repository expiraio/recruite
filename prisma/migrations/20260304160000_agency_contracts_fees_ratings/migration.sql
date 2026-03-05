-- CreateEnum
CREATE TYPE "AgencyFeeType" AS ENUM ('percentage', 'fixed');

-- CreateTable
CREATE TABLE "agency_contracts" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "agency_id" TEXT NOT NULL,
    "job_offer_id" TEXT,
    "fee_type" "AgencyFeeType" NOT NULL,
    "percentage_value" INTEGER,
    "amount_cents" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agency_contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agency_fees" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "agency_id" TEXT NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agency_fees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agency_ratings" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "agency_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "created_by_recruiter_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agency_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agency_contracts_agency_id_job_offer_id_key" ON "agency_contracts"("agency_id", "job_offer_id");

-- CreateIndex
CREATE INDEX "agency_contracts_company_id_idx" ON "agency_contracts"("company_id");

-- CreateIndex
CREATE INDEX "agency_contracts_agency_id_idx" ON "agency_contracts"("agency_id");

-- CreateIndex
CREATE UNIQUE INDEX "agency_fees_application_id_key" ON "agency_fees"("application_id");

-- CreateIndex
CREATE INDEX "agency_fees_agency_id_idx" ON "agency_fees"("agency_id");

-- CreateIndex
CREATE INDEX "agency_fees_status_idx" ON "agency_fees"("status");

-- CreateIndex
CREATE UNIQUE INDEX "agency_ratings_application_id_key" ON "agency_ratings"("application_id");

-- CreateIndex
CREATE INDEX "agency_ratings_agency_id_idx" ON "agency_ratings"("agency_id");

-- AddForeignKey
ALTER TABLE "agency_contracts" ADD CONSTRAINT "agency_contracts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "recruiter_companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_contracts" ADD CONSTRAINT "agency_contracts_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_contracts" ADD CONSTRAINT "agency_contracts_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_fees" ADD CONSTRAINT "agency_fees_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_fees" ADD CONSTRAINT "agency_fees_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_ratings" ADD CONSTRAINT "agency_ratings_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_ratings" ADD CONSTRAINT "agency_ratings_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agency_ratings" ADD CONSTRAINT "agency_ratings_created_by_recruiter_id_fkey" FOREIGN KEY ("created_by_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
