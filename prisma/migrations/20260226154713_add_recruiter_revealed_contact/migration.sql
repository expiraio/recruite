-- CreateTable
CREATE TABLE "recruiter_revealed_contacts" (
    "id" TEXT NOT NULL,
    "recruiter_id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "revealed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recruiter_revealed_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recruiter_revealed_contacts_recruiter_id_idx" ON "recruiter_revealed_contacts"("recruiter_id");

-- CreateIndex
CREATE INDEX "recruiter_revealed_contacts_candidate_id_idx" ON "recruiter_revealed_contacts"("candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "recruiter_revealed_contacts_recruiter_id_candidate_id_key" ON "recruiter_revealed_contacts"("recruiter_id", "candidate_id");

-- AddForeignKey
ALTER TABLE "recruiter_revealed_contacts" ADD CONSTRAINT "recruiter_revealed_contacts_recruiter_id_fkey" FOREIGN KEY ("recruiter_id") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_revealed_contacts" ADD CONSTRAINT "recruiter_revealed_contacts_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
