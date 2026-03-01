-- CreateEnum
CREATE TYPE "MemberDealStatus" AS ENUM ('pending', 'approved', 'rejected');

-- AlterEnum
ALTER TYPE "InvoiceType" ADD VALUE 'candidate_bonus';

-- AlterTable
ALTER TABLE "member_deals" ADD COLUMN     "status" "MemberDealStatus" NOT NULL DEFAULT 'approved',
ADD COLUMN     "submitted_by_user_id" TEXT;

-- CreateIndex
CREATE INDEX "member_deals_status_idx" ON "member_deals"("status");

-- CreateIndex
CREATE INDEX "member_deals_submitted_by_user_id_idx" ON "member_deals"("submitted_by_user_id");

-- AddForeignKey
ALTER TABLE "member_deals" ADD CONSTRAINT "member_deals_submitted_by_user_id_fkey" FOREIGN KEY ("submitted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
