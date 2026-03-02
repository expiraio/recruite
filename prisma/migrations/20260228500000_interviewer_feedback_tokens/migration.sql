-- CreateTable
CREATE TABLE "interview_feedback_tokens" (
    "id" TEXT NOT NULL,
    "interview_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "invited_email" VARCHAR(255),
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_feedback_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_feedback_submissions" (
    "id" TEXT NOT NULL,
    "token_id" TEXT NOT NULL,
    "criterion_id" TEXT NOT NULL,
    "rating" "ScorecardRating" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_feedback_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "interview_feedback_tokens_token_key" ON "interview_feedback_tokens"("token");
CREATE INDEX "interview_feedback_tokens_interview_id_idx" ON "interview_feedback_tokens"("interview_id");
CREATE INDEX "interview_feedback_tokens_token_idx" ON "interview_feedback_tokens"("token");
CREATE UNIQUE INDEX "interview_feedback_submissions_token_id_criterion_id_key" ON "interview_feedback_submissions"("token_id", "criterion_id");
CREATE INDEX "interview_feedback_submissions_token_id_idx" ON "interview_feedback_submissions"("token_id");
CREATE INDEX "interview_feedback_submissions_criterion_id_idx" ON "interview_feedback_submissions"("criterion_id");

-- AddForeignKey
ALTER TABLE "interview_feedback_tokens" ADD CONSTRAINT "interview_feedback_tokens_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "interviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "interview_feedback_submissions" ADD CONSTRAINT "interview_feedback_submissions_token_id_fkey" FOREIGN KEY ("token_id") REFERENCES "interview_feedback_tokens"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "interview_feedback_submissions" ADD CONSTRAINT "interview_feedback_submissions_criterion_id_fkey" FOREIGN KEY ("criterion_id") REFERENCES "scorecard_criteria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
