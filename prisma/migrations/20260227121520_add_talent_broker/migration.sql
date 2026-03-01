-- CreateEnum
CREATE TYPE "TalentReferralStatus" AS ENUM ('pending_consent', 'consented', 'submitted', 'interviewed', 'final_interview', 'offered', 'hired', 'paid_partial', 'paid_full', 'cancelled');

-- CreateEnum
CREATE TYPE "BountyEscrowStatus" AS ENUM ('draft', 'locked', 'released', 'refunded');

-- CreateEnum
CREATE TYPE "ScoutLevel" AS ENUM ('debutant', 'confirme', 'expert', 'pro');

-- CreateTable
CREATE TABLE "scout_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "level" "ScoutLevel" NOT NULL DEFAULT 'debutant',
    "successful_placements" INTEGER NOT NULL DEFAULT 0,
    "total_earned_cents" INTEGER NOT NULL DEFAULT 0,
    "network_earned_cents" INTEGER NOT NULL DEFAULT 0,
    "referred_by_scout_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scout_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bounties" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "job_offer_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "reward_cents" INTEGER NOT NULL,
    "escrow_status" "BountyEscrowStatus" NOT NULL DEFAULT 'draft',
    "deadline" DATE,
    "filled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bounties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_referrals" (
    "id" TEXT NOT NULL,
    "scout_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "job_offer_id" TEXT,
    "bounty_id" TEXT,
    "status" "TalentReferralStatus" NOT NULL DEFAULT 'pending_consent',
    "consent_token" TEXT,
    "consent_token_expires_at" TIMESTAMP(3),
    "consent_at" TIMESTAMP(3),
    "micro_submitted_cents" INTEGER NOT NULL DEFAULT 0,
    "micro_interview_cents" INTEGER NOT NULL DEFAULT 0,
    "micro_final_cents" INTEGER NOT NULL DEFAULT 0,
    "commission_offer_pct" DECIMAL(5,2),
    "commission_full_cents" INTEGER NOT NULL DEFAULT 0,
    "paid_at" TIMESTAMP(3),
    "hired_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_referrals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scout_profiles_user_id_key" ON "scout_profiles"("user_id");

-- CreateIndex
CREATE INDEX "scout_profiles_user_id_idx" ON "scout_profiles"("user_id");

-- CreateIndex
CREATE INDEX "scout_profiles_level_idx" ON "scout_profiles"("level");

-- CreateIndex
CREATE INDEX "bounties_recruiter_id_idx" ON "bounties"("recruiter_id");

-- CreateIndex
CREATE INDEX "bounties_job_offer_id_idx" ON "bounties"("job_offer_id");

-- CreateIndex
CREATE INDEX "bounties_escrow_status_idx" ON "bounties"("escrow_status");

-- CreateIndex
CREATE INDEX "bounties_deadline_idx" ON "bounties"("deadline");

-- CreateIndex
CREATE UNIQUE INDEX "talent_referrals_consent_token_key" ON "talent_referrals"("consent_token");

-- CreateIndex
CREATE INDEX "talent_referrals_scout_id_idx" ON "talent_referrals"("scout_id");

-- CreateIndex
CREATE INDEX "talent_referrals_candidate_id_idx" ON "talent_referrals"("candidate_id");

-- CreateIndex
CREATE INDEX "talent_referrals_job_offer_id_idx" ON "talent_referrals"("job_offer_id");

-- CreateIndex
CREATE INDEX "talent_referrals_bounty_id_idx" ON "talent_referrals"("bounty_id");

-- CreateIndex
CREATE INDEX "talent_referrals_status_idx" ON "talent_referrals"("status");

-- CreateIndex
CREATE UNIQUE INDEX "talent_referrals_candidate_id_job_offer_id_key" ON "talent_referrals"("candidate_id", "job_offer_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_referrals_candidate_id_bounty_id_key" ON "talent_referrals"("candidate_id", "bounty_id");

-- AddForeignKey
ALTER TABLE "scout_profiles" ADD CONSTRAINT "scout_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bounties" ADD CONSTRAINT "bounties_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_referrals" ADD CONSTRAINT "talent_referrals_scout_id_fkey" FOREIGN KEY ("scout_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_referrals" ADD CONSTRAINT "talent_referrals_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_referrals" ADD CONSTRAINT "talent_referrals_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_referrals" ADD CONSTRAINT "talent_referrals_bounty_id_fkey" FOREIGN KEY ("bounty_id") REFERENCES "bounties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
