-- Team Preview: indicateurs équipe sur l'offre
ALTER TABLE "job_offers" ADD COLUMN "team_tenure_summary" TEXT;
ALTER TABLE "job_offers" ADD COLUMN "team_last_departure" TEXT;

-- Avis anonymes sur les managers (anciens collaborateurs)
CREATE TABLE "manager_reviews" (
    "id" TEXT NOT NULL,
    "team_member_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "is_anonymous" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "manager_reviews_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "manager_reviews_team_member_id_idx" ON "manager_reviews"("team_member_id");

ALTER TABLE "manager_reviews" ADD CONSTRAINT "manager_reviews_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "team_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
