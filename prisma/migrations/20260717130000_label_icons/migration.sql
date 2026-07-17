-- AlterTable
ALTER TABLE "Label" ADD COLUMN "icon" TEXT;

-- Backfill icons for default labels that were already initialized.
UPDATE "Label" SET "icon" = 'heart-pulse' WHERE "name" = 'Health';
UPDATE "Label" SET "icon" = 'ruler' WHERE "name" = 'Growth';
UPDATE "Label" SET "icon" = 'graduation-cap' WHERE "name" = 'Education';
UPDATE "Label" SET "icon" = 'trophy' WHERE "name" = 'Sports & Activities';
UPDATE "Label" SET "icon" = 'plane' WHERE "name" = 'Travel';
UPDATE "Label" SET "icon" = 'palette' WHERE "name" = 'Artwork';
UPDATE "Label" SET "icon" = 'quote' WHERE "name" = 'Quotes';
UPDATE "Label" SET "icon" = 'file-text' WHERE "name" = 'Documents';
