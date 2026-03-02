-- CreateEnum
CREATE TYPE "NoteVisibility" AS ENUM ('private', 'team', 'manager');

-- AlterTable
ALTER TABLE "application_notes" ADD COLUMN "visibility" "NoteVisibility" NOT NULL DEFAULT 'team';
