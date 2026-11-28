-- Remove public-sector job listings and their sync state
DELETE FROM "JobListing" WHERE "sector" <> 'ozel';
DELETE FROM "JobSyncState" WHERE "id" <> 'ozel';

-- DropIndex
DROP INDEX "JobListing_sector_idx";

-- AlterTable
ALTER TABLE "JobListing" DROP COLUMN "sector";
