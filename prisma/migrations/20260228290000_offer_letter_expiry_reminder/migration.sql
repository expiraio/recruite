-- AlterTable
ALTER TABLE "offer_letters" ADD COLUMN IF NOT EXISTS "expiry_reminder_sent_at" TIMESTAMP(3);
