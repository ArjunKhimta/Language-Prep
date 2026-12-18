-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "DailyActivity_date_idx" ON "DailyActivity"("date");
