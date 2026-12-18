-- AlterEnum
ALTER TYPE "ExerciseType" ADD VALUE 'SPEAKING';

-- AlterTable
ALTER TABLE "AttemptAnswer" ADD COLUMN     "skipped" BOOLEAN NOT NULL DEFAULT false;
