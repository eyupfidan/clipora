-- AlterTable
ALTER TABLE "JobListing" ADD COLUMN "sector" TEXT NOT NULL DEFAULT 'devlet';

-- CreateIndex
CREATE INDEX "JobListing_sector_idx" ON "JobListing"("sector");
