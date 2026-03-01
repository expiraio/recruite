-- CreateEnum
CREATE TYPE "ContactSubject" AS ENUM ('enterprise', 'support', 'other');

-- CreateEnum
CREATE TYPE "ContactLeadStatus" AS ENUM ('new', 'read', 'replied');

-- CreateTable
CREATE TABLE "contact_leads" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "company" TEXT,
    "subject" "ContactSubject" NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ContactLeadStatus" NOT NULL DEFAULT 'new',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_leads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_leads_subject_idx" ON "contact_leads"("subject");

-- CreateIndex
CREATE INDEX "contact_leads_status_idx" ON "contact_leads"("status");

-- CreateIndex
CREATE INDEX "contact_leads_created_at_idx" ON "contact_leads"("created_at");
