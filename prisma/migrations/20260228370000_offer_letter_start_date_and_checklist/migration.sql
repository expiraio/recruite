-- AlterTable
ALTER TABLE "offer_letters" ADD COLUMN "start_date" DATE;

-- CreateTable
CREATE TABLE "onboarding_checklist_items" (
    "id" TEXT NOT NULL,
    "offer_letter_id" TEXT NOT NULL,
    "role" VARCHAR(80) NOT NULL,
    "label" VARCHAR(500) NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "onboarding_checklist_items_offer_letter_id_idx" ON "onboarding_checklist_items"("offer_letter_id");

-- AddForeignKey
ALTER TABLE "onboarding_checklist_items" ADD CONSTRAINT "onboarding_checklist_items_offer_letter_id_fkey" FOREIGN KEY ("offer_letter_id") REFERENCES "offer_letters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
