-- CreateTable
CREATE TABLE "pipeline_automations" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "trigger_type" TEXT NOT NULL DEFAULT 'stage_entered',
    "source_stage" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'send_email',
    "config" JSONB NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pipeline_automations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pipeline_automations_job_offer_id_idx" ON "pipeline_automations"("job_offer_id");

-- CreateIndex
CREATE INDEX "pipeline_automations_job_offer_id_trigger_type_source_stage_idx" ON "pipeline_automations"("job_offer_id", "trigger_type", "source_stage");

-- AddForeignKey
ALTER TABLE "pipeline_automations" ADD CONSTRAINT "pipeline_automations_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
