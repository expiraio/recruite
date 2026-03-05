-- CreateTable
CREATE TABLE "async_video_questions" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "max_duration_seconds" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "async_video_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "async_video_responses" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "video_file_url" TEXT NOT NULL,
    "duration_seconds" INTEGER,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "async_video_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "async_video_questions_job_offer_id_idx" ON "async_video_questions"("job_offer_id");

-- CreateIndex
CREATE UNIQUE INDEX "async_video_responses_application_id_question_id_key" ON "async_video_responses"("application_id", "question_id");

-- CreateIndex
CREATE INDEX "async_video_responses_application_id_idx" ON "async_video_responses"("application_id");

-- CreateIndex
CREATE INDEX "async_video_responses_question_id_idx" ON "async_video_responses"("question_id");

-- AddForeignKey
ALTER TABLE "async_video_questions" ADD CONSTRAINT "async_video_questions_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "async_video_responses" ADD CONSTRAINT "async_video_responses_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "async_video_responses" ADD CONSTRAINT "async_video_responses_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "async_video_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
