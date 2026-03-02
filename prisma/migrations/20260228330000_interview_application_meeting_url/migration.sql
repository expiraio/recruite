-- AlterTable: add optional application link and meeting URL to interviews
ALTER TABLE "interviews" ADD COLUMN "application_id" TEXT;
ALTER TABLE "interviews" ADD COLUMN "meeting_url" TEXT;

-- CreateIndex
CREATE INDEX "interviews_application_id_idx" ON "interviews"("application_id");

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_application_id_fkey"
  FOREIGN KEY ("application_id") REFERENCES "job_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;
