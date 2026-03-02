-- CreateTable
CREATE TABLE "job_offer_approvals" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_by_recruiter_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_offer_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_offer_approval_steps" (
    "id" TEXT NOT NULL,
    "approval_id" TEXT NOT NULL,
    "step_order" INTEGER NOT NULL,
    "approver_recruiter_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "commented_at" TIMESTAMP(3),
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_offer_approval_steps_pkey" PRIMARY KEY ("id")
);

-- Add column to job_offers
ALTER TABLE "job_offers" ADD COLUMN "current_approval_id" TEXT;

-- CreateIndex
CREATE INDEX "job_offer_approvals_job_offer_id_idx" ON "job_offer_approvals"("job_offer_id");
CREATE INDEX "job_offer_approvals_submitted_by_recruiter_id_idx" ON "job_offer_approvals"("submitted_by_recruiter_id");
CREATE INDEX "job_offer_approvals_status_idx" ON "job_offer_approvals"("status");
CREATE UNIQUE INDEX "job_offers_current_approval_id_key" ON "job_offers"("current_approval_id");
CREATE UNIQUE INDEX "job_offer_approval_steps_approval_id_step_order_key" ON "job_offer_approval_steps"("approval_id", "step_order");
CREATE INDEX "job_offer_approval_steps_approval_id_idx" ON "job_offer_approval_steps"("approval_id");
CREATE INDEX "job_offer_approval_steps_approver_recruiter_id_idx" ON "job_offer_approval_steps"("approver_recruiter_id");

-- AddForeignKey
ALTER TABLE "job_offer_approvals" ADD CONSTRAINT "job_offer_approvals_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "job_offer_approvals" ADD CONSTRAINT "job_offer_approvals_submitted_by_recruiter_id_fkey" FOREIGN KEY ("submitted_by_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "job_offer_approval_steps" ADD CONSTRAINT "job_offer_approval_steps_approval_id_fkey" FOREIGN KEY ("approval_id") REFERENCES "job_offer_approvals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "job_offer_approval_steps" ADD CONSTRAINT "job_offer_approval_steps_approver_recruiter_id_fkey" FOREIGN KEY ("approver_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "job_offers" ADD CONSTRAINT "job_offers_current_approval_id_fkey" FOREIGN KEY ("current_approval_id") REFERENCES "job_offer_approvals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
