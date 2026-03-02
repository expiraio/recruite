-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "referral_code" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_referral_code_key" ON "users"("referral_code");

-- AlterTable
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "referred_by_user_id" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "job_applications_referred_by_user_id_idx" ON "job_applications"("referred_by_user_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_referred_by_user_id_fkey" FOREIGN KEY ("referred_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
