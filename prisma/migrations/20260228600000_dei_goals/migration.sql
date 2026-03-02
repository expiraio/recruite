-- CreateTable
CREATE TABLE "dei_goals" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "dimension_value" TEXT NOT NULL,
    "target_percentage" INTEGER NOT NULL,
    "deadline" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dei_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dei_goals_company_id_idx" ON "dei_goals"("company_id");

-- AddForeignKey
ALTER TABLE "dei_goals" ADD CONSTRAINT "dei_goals_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "recruiter_companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
