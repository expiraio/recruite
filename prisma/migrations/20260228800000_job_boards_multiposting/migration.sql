-- CreateTable
CREATE TABLE IF NOT EXISTS "job_boards" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "url_template" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_boards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "job_postings" (
    "id" TEXT NOT NULL,
    "job_offer_id" TEXT NOT NULL,
    "job_board_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'not_published',
    "posted_at" TIMESTAMP(3),
    "cost_cents" INTEGER,
    "external_id" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_postings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "job_boards_slug_key" ON "job_boards"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "job_postings_job_offer_id_job_board_id_key" ON "job_postings"("job_offer_id", "job_board_id");
CREATE INDEX IF NOT EXISTS "job_postings_job_offer_id_idx" ON "job_postings"("job_offer_id");
CREATE INDEX IF NOT EXISTS "job_postings_job_board_id_idx" ON "job_postings"("job_board_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_job_offer_id_fkey" FOREIGN KEY ("job_offer_id") REFERENCES "job_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_job_board_id_fkey" FOREIGN KEY ("job_board_id") REFERENCES "job_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seed default job boards (idempotent: insert only if slug not exists)
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'LinkedIn', 'linkedin', 'https://www.linkedin.com/jobs/post', 0, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'linkedin');
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'Indeed', 'indeed', 'https://fr.indeed.com', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'indeed');
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'Welcome to the Jungle', 'wttj', 'https://www.welcometothejungle.com', 2, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'wttj');
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'Glassdoor', 'glassdoor', 'https://www.glassdoor.fr', 3, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'glassdoor');
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'APEC', 'apec', 'https://www.apec.fr', 4, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'apec');
INSERT INTO "job_boards" ("id", "name", "slug", "url_template", "display_order", "created_at", "updated_at")
SELECT gen_random_uuid()::text, 'Pôle Emploi', 'pole_emploi', 'https://candidat.pole-emploi.fr', 5, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "job_boards" WHERE "slug" = 'pole_emploi');
