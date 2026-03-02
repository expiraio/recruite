-- AlterEnum (PostgreSQL: add enum value)
ALTER TYPE "OfferLetterStatus" ADD VALUE 'pending_approval';

-- AlterTable
ALTER TABLE "offer_letters" ADD COLUMN "current_approval_id" TEXT;

-- CreateTable
CREATE TABLE "offer_letter_approvals" (
    "id" TEXT NOT NULL,
    "offer_letter_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_by_recruiter_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offer_letter_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offer_letter_approval_steps" (
    "id" TEXT NOT NULL,
    "approval_id" TEXT NOT NULL,
    "step_order" INTEGER NOT NULL,
    "approver_recruiter_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "commented_at" TIMESTAMP(3),
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offer_letter_approval_steps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "offer_letter_approvals_offer_letter_id_key" ON "offer_letter_approvals"("offer_letter_id");

-- CreateIndex
CREATE INDEX "offer_letter_approvals_offer_letter_id_idx" ON "offer_letter_approvals"("offer_letter_id");

-- CreateIndex
CREATE INDEX "offer_letter_approvals_submitted_by_recruiter_id_idx" ON "offer_letter_approvals"("submitted_by_recruiter_id");

-- CreateIndex
CREATE INDEX "offer_letter_approvals_status_idx" ON "offer_letter_approvals"("status");

-- CreateIndex
CREATE UNIQUE INDEX "offer_letter_approval_steps_approval_id_step_order_key" ON "offer_letter_approval_steps"("approval_id", "step_order");

-- CreateIndex
CREATE INDEX "offer_letter_approval_steps_approval_id_idx" ON "offer_letter_approval_steps"("approval_id");

-- CreateIndex
CREATE INDEX "offer_letter_approval_steps_approver_recruiter_id_idx" ON "offer_letter_approval_steps"("approver_recruiter_id");

-- CreateIndex
CREATE UNIQUE INDEX "offer_letters_current_approval_id_key" ON "offer_letters"("current_approval_id");

-- AddForeignKey
ALTER TABLE "offer_letter_approvals" ADD CONSTRAINT "offer_letter_approvals_offer_letter_id_fkey" FOREIGN KEY ("offer_letter_id") REFERENCES "offer_letters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letter_approvals" ADD CONSTRAINT "offer_letter_approvals_submitted_by_recruiter_id_fkey" FOREIGN KEY ("submitted_by_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letter_approval_steps" ADD CONSTRAINT "offer_letter_approval_steps_approval_id_fkey" FOREIGN KEY ("approval_id") REFERENCES "offer_letter_approvals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letter_approval_steps" ADD CONSTRAINT "offer_letter_approval_steps_approver_recruiter_id_fkey" FOREIGN KEY ("approver_recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_letters" ADD CONSTRAINT "offer_letters_current_approval_id_fkey" FOREIGN KEY ("current_approval_id") REFERENCES "offer_letter_approvals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
