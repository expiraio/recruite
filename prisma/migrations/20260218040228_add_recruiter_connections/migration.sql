-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('pending', 'accepted', 'declined');

-- CreateTable
CREATE TABLE "recruiter_connections" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "status" "ConnectionStatus" NOT NULL DEFAULT 'pending',
    "message" TEXT,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMP(3),

    CONSTRAINT "recruiter_connections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recruiter_connections_recruiter_id_idx" ON "recruiter_connections"("recruiter_id");

-- CreateIndex
CREATE INDEX "recruiter_connections_candidate_id_idx" ON "recruiter_connections"("candidate_id");

-- CreateIndex
CREATE INDEX "recruiter_connections_status_idx" ON "recruiter_connections"("status");

-- CreateIndex
CREATE UNIQUE INDEX "recruiter_connections_recruiter_id_candidate_id_key" ON "recruiter_connections"("recruiter_id", "candidate_id");

-- AddForeignKey
ALTER TABLE "recruiter_connections" ADD CONSTRAINT "recruiter_connections_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_connections" ADD CONSTRAINT "recruiter_connections_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
