ALTER TABLE "JournalEntry" ADD COLUMN "color" TEXT NOT NULL DEFAULT '#fffdf7';

CREATE TABLE "JournalEntryImage" (
    "id" TEXT NOT NULL,
    "journalEntryId" TEXT NOT NULL,
    "storageName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalEntryImage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JournalEntryAttachment" (
    "id" TEXT NOT NULL,
    "journalEntryId" TEXT NOT NULL,
    "storageName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalEntryAttachment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JournalEntryImage_storageName_key" ON "JournalEntryImage"("storageName");
CREATE INDEX "JournalEntryImage_journalEntryId_idx" ON "JournalEntryImage"("journalEntryId");
CREATE UNIQUE INDEX "JournalEntryAttachment_storageName_key" ON "JournalEntryAttachment"("storageName");
CREATE INDEX "JournalEntryAttachment_journalEntryId_idx" ON "JournalEntryAttachment"("journalEntryId");

ALTER TABLE "JournalEntryImage" ADD CONSTRAINT "JournalEntryImage_journalEntryId_fkey"
FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "JournalEntryAttachment" ADD CONSTRAINT "JournalEntryAttachment_journalEntryId_fkey"
FOREIGN KEY ("journalEntryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
