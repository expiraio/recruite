-- CreateTable
CREATE TABLE "interview_guides" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_guides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview_guide_questions" (
    "id" TEXT NOT NULL,
    "guide_id" TEXT NOT NULL,
    "criterion_id" TEXT,
    "question_text" TEXT NOT NULL,
    "star_hint" VARCHAR(500),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_guide_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "interview_guides_job_offer_id_idx" ON "interview_guides"("job_offer_id");

-- CreateIndex
CREATE INDEX "interview_guide_questions_guide_id_idx" ON "interview_guide_questions"("guide_id");

-- CreateIndex
CREATE INDEX "interview_guide_questions_criterion_id_idx" ON "interview_guide_questions"("criterion_id");

-- AddForeignKey
ALTER TABLE "interview_guides" ADD CONSTRAINT "interview_guides_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_guide_questions" ADD CONSTRAINT "interview_guide_questions_guide_id_fkey" FOREIGN KEY ("guide_id") REFERENCES "interview_guides"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_guide_questions" ADD CONSTRAINT "interview_guide_questions_criterion_id_fkey" FOREIGN KEY ("criterion_id") REFERENCES "scorecard_criteria"("id") ON DELETE SET NULL ON UPDATE CASCADE;
