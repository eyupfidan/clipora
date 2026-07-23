-- AlterTable
ALTER TABLE "Label" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

-- Preserve the previous alphabetical order for existing users.
WITH ranked_labels AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (
            PARTITION BY "userId"
            ORDER BY LOWER("name"), "createdAt", "id"
        ) - 1 AS "nextPosition"
    FROM "Label"
)
UPDATE "Label"
SET "position" = ranked_labels."nextPosition"
FROM ranked_labels
WHERE "Label"."id" = ranked_labels."id";
