-- CreateTable
CREATE TABLE "outreach_sequences" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "job_offer_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outreach_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outreach_steps" (
    "id" TEXT NOT NULL,
    "sequence_id" TEXT NOT NULL,
    "step_order" INTEGER NOT NULL,
    "delay_days" INTEGER NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "outreach_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outreach_recipients" (
    "id" TEXT NOT NULL,
    "sequence_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "current_step_index" INTEGER NOT NULL DEFAULT 0,
    "next_step_at" TIMESTAMP(3),
    "last_sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outreach_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outreach_events" (
    "id" TEXT NOT NULL,
    "recipient_id" TEXT NOT NULL,
    "step_index" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "outreach_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outreach_sequences_recruiter_id_idx" ON "outreach_sequences"("recruiter_id");

-- CreateIndex
CREATE INDEX "outreach_sequences_job_offer_id_idx" ON "outreach_sequences"("job_offer_id");

-- CreateIndex
CREATE INDEX "outreach_steps_sequence_id_idx" ON "outreach_steps"("sequence_id");

-- CreateIndex
CREATE UNIQUE INDEX "outreach_recipients_sequence_id_candidate_id_key" ON "outreach_recipients"("sequence_id", "candidate_id");

-- CreateIndex
CREATE INDEX "outreach_recipients_sequence_id_idx" ON "outreach_recipients"("sequence_id");

-- CreateIndex
CREATE INDEX "outreach_recipients_candidate_id_idx" ON "outreach_recipients"("candidate_id");

-- CreateIndex
CREATE INDEX "outreach_recipients_next_step_at_idx" ON "outreach_recipients"("next_step_at");

-- CreateIndex
CREATE INDEX "outreach_events_recipient_id_idx" ON "outreach_events"("recipient_id");

-- AddForeignKey
ALTER TABLE "outreach_sequences" ADD CONSTRAINT "outreach_sequences_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_sequences" ADD CONSTRAINT "outreach_sequences_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_steps" ADD CONSTRAINT "outreach_steps_sequence_id_fkey" FOREIGN KEY ("sequence_id") REFERENCES "outreach_sequences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_recipients" ADD CONSTRAINT "outreach_recipients_sequence_id_fkey" FOREIGN KEY ("sequence_id") REFERENCES "outreach_sequences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_recipients" ADD CONSTRAINT "outreach_recipients_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outreach_events" ADD CONSTRAINT "outreach_events_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "outreach_recipients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
