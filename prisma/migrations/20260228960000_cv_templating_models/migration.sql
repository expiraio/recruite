-- CreateEnum (idempotent: skip if type already exists)
DO $$ BEGIN
  CREATE TYPE "CvTemplateTier" AS ENUM ('free', 'premium');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "CvTemplateCategory" AS ENUM ('professional', 'creative', 'minimalist', 'technical', 'executive', 'academic', 'contemporary');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "cv_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "CvTemplateCategory" NOT NULL,
    "tier" "CvTemplateTier" NOT NULL DEFAULT 'free',
    "description" TEXT,
    "thumbnail_url" TEXT,
    "layout" TEXT NOT NULL DEFAULT 'single_column',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cv_templates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "cv_documents" (
    "id" TEXT NOT NULL,
    "candidate_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sections" JSONB NOT NULL,
    "customizations" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cv_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "cv_versions" (
    "id" TEXT NOT NULL,
    "cv_document_id" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cv_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "cv_templates_slug_key" ON "cv_templates"("slug");
CREATE INDEX IF NOT EXISTS "cv_templates_tier_idx" ON "cv_templates"("tier");
CREATE INDEX IF NOT EXISTS "cv_templates_category_idx" ON "cv_templates"("category");
CREATE INDEX IF NOT EXISTS "cv_documents_candidate_id_idx" ON "cv_documents"("candidate_id");
CREATE INDEX IF NOT EXISTS "cv_documents_template_id_idx" ON "cv_documents"("template_id");
CREATE INDEX IF NOT EXISTS "cv_versions_cv_document_id_idx" ON "cv_versions"("cv_document_id");
CREATE INDEX IF NOT EXISTS "cv_versions_created_at_idx" ON "cv_versions"("created_at");

-- AddForeignKey (idempotent: add only if constraint does not exist)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cv_documents_candidate_id_fkey') THEN
    ALTER TABLE "cv_documents" ADD CONSTRAINT "cv_documents_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cv_documents_template_id_fkey') THEN
    ALTER TABLE "cv_documents" ADD CONSTRAINT "cv_documents_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "cv_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cv_versions_cv_document_id_fkey') THEN
    ALTER TABLE "cv_versions" ADD CONSTRAINT "cv_versions_cv_document_id_fkey" FOREIGN KEY ("cv_document_id") REFERENCES "cv_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
