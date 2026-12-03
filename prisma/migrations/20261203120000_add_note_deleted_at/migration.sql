ALTER TABLE "Note" ADD COLUMN "deletedAt" TIMESTAMP(3);

UPDATE "Note" SET "deletedAt" = CURRENT_TIMESTAMP WHERE "isDeleted" = true;

CREATE INDEX "Note_isDeleted_deletedAt_idx" ON "Note"("isDeleted", "deletedAt");

CREATE OR REPLACE FUNCTION "set_note_deleted_at"() RETURNS TRIGGER AS $$
BEGIN
  IF NEW."isDeleted" AND (TG_OP = 'INSERT' OR NOT OLD."isDeleted") THEN
    NEW."deletedAt" := CURRENT_TIMESTAMP;
  ELSIF NOT NEW."isDeleted" THEN
    NEW."deletedAt" := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "Note_set_deleted_at"
BEFORE INSERT OR UPDATE OF "isDeleted" ON "Note"
FOR EACH ROW EXECUTE FUNCTION "set_note_deleted_at"();
