ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "recruiter_feedback_to_candidate" TEXT;
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "candidate_feedback_sent_at" TIMESTAMP(3);
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "candidate_feedback_reminder_sent_at" TIMESTAMP(3);
