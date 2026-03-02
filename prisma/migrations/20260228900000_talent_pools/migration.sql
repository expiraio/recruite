-- CreateTable
CREATE TABLE "talent_pools" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "talent_pools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "talent_pool_members" (
    "id" TEXT NOT NULL,
    "pool_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "talent_pool_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "talent_pools_recruiter_id_idx" ON "talent_pools"("recruiter_id");

-- CreateIndex
CREATE UNIQUE INDEX "talent_pool_members_pool_id_candidate_id_key" ON "talent_pool_members"("pool_id", "candidate_id");

-- CreateIndex
CREATE INDEX "talent_pool_members_pool_id_idx" ON "talent_pool_members"("pool_id");

-- CreateIndex
CREATE INDEX "talent_pool_members_candidate_id_idx" ON "talent_pool_members"("candidate_id");

-- AddForeignKey
ALTER TABLE "talent_pools" ADD CONSTRAINT "talent_pools_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_pool_members" ADD CONSTRAINT "talent_pool_members_pool_id_fkey" FOREIGN KEY ("pool_id") REFERENCES "talent_pools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "talent_pool_members" ADD CONSTRAINT "talent_pool_members_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
