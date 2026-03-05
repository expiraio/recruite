-- Portail agence (07): AgencyUser + JobOffer.openToAgencies
-- 1. Add 'agency' to UserRole enum
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'agency';

-- 2. Create agency_users table (user linked to one agency for portal login)
CREATE TABLE IF NOT EXISTS "agency_users" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "agency_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agency_users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "agency_users_user_id_key" ON "agency_users"("user_id");
CREATE INDEX IF NOT EXISTS "agency_users_agency_id_idx" ON "agency_users"("agency_id");

ALTER TABLE "agency_users" ADD CONSTRAINT "agency_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "agency_users" ADD CONSTRAINT "agency_users_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 3. Add open_to_agencies to job_offers
ALTER TABLE "job_offers" ADD COLUMN IF NOT EXISTS "open_to_agencies" BOOLEAN NOT NULL DEFAULT false;
