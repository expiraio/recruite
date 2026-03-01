-- CreateEnum
CREATE TYPE "MemberDealCategory" AS ENUM ('formation', 'outils', 'coaching', 'autre');

-- CreateEnum
CREATE TYPE "MemberDealAudience" AS ENUM ('candidate', 'recruiter', 'both');

-- CreateTable
CREATE TABLE "member_deals" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "partner_name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "MemberDealCategory" NOT NULL DEFAULT 'autre',
    "audience" "MemberDealAudience" NOT NULL DEFAULT 'both',
    "discount_label" TEXT,
    "cta_label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "valid_until" DATE,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_deals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "member_deals_active_idx" ON "member_deals"("active");

-- CreateIndex
CREATE INDEX "member_deals_category_idx" ON "member_deals"("category");

-- CreateIndex
CREATE INDEX "member_deals_audience_idx" ON "member_deals"("audience");
