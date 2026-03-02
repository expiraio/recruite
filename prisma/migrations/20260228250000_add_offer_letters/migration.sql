-- CreateEnum
CREATE TYPE "OfferLetterStatus" AS ENUM ('draft', 'sent', 'signed', 'expired', 'withdrawn');

-- CreateTable
CREATE TABLE IF NOT EXISTS "offer_letters" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "status" "OfferLetterStatus" NOT NULL DEFAULT 'draft',
    "body_html" TEXT NOT NULL,
    "view_token" TEXT,
    "sent_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offer_letters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "offer_letters_application_id_key" ON "offer_letters"("application_id");
CREATE UNIQUE INDEX IF NOT EXISTS "offer_letters_view_token_key" ON "offer_letters"("view_token");
CREATE INDEX IF NOT EXISTS "offer_letters_application_id_idx" ON "offer_letters"("application_id");
CREATE INDEX IF NOT EXISTS "offer_letters_view_token_idx" ON "offer_letters"("view_token");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "offer_letters" ADD CONSTRAINT "offer_letters_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
