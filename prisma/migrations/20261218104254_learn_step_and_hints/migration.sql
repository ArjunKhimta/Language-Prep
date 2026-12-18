-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "learn" JSONB;

-- AlterTable
ALTER TABLE "LessonAttempt" ADD COLUMN     "hintedExerciseIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
