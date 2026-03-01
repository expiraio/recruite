-- AlterTable: store embeddings as JSONB (array of floats), no pgvector extension required
ALTER TABLE "candidate_profiles" ADD COLUMN "embedding" JSONB,
ADD COLUMN "embedding_model" TEXT;
