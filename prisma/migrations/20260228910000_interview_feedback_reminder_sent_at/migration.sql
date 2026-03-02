-- AlterTable
ALTER TABLE "interview_feedback_tokens" ADD COLUMN IF NOT EXISTS "feedback_reminder_sent_at" TIMESTAMP(3);
