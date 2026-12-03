import { prisma } from "@/lib/database/prisma";
import { requireUserId } from "@/lib/auth/current-user";
import { getNextMonth, isValidMonth } from "@/lib/journal/date";
import { getSearchVariations } from "@/lib/utils/search";
import type { JournalEntrySummary, JournalMonthSummary } from "@/types/journal";

const maxSearchResults = 100;

export async function getJournalEntries(month?: string, query?: string): Promise<JournalEntrySummary[]> {
  const userId = await requireUserId();

  if (month && !isValidMonth(month)) return [];

  const variations = query ? getSearchVariations(query) : [];

  return prisma.journalEntry.findMany({
    where: {
      userId,
      ...(month
        ? {
            entryDate: {
              gte: `${month}-01`,
              lt: `${getNextMonth(month)}-01`
            }
          }
        : {}),
      ...(variations.length > 0
        ? {
            OR: variations.flatMap((variation) => [
              { title: { contains: variation, mode: "insensitive" as const } },
              { content: { contains: variation, mode: "insensitive" as const } }
            ])
          }
        : {})
    },
    ...(variations.length > 0 && !month ? { take: maxSearchResults } : {}),
    select: {
      id: true,
      entryDate: true,
      title: true,
      content: true,
      color: true,
      createdAt: true,
      updatedAt: true,
      images: {
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          size: true,
          createdAt: true
        },
        orderBy: { createdAt: "asc" }
      },
      attachments: {
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          size: true,
          createdAt: true
        },
        orderBy: { createdAt: "asc" }
      }
    },
    orderBy: { entryDate: "desc" }
  });
}

export async function getJournalMonths(): Promise<JournalMonthSummary[]> {
  const userId = await requireUserId();
  const months = await prisma.$queryRaw<Array<{
    month: string;
    entryCount: number;
    title: string;
    content: string;
    color: string;
    imageId: string | null;
    imageName: string | null;
    imageCount: number;
    attachmentCount: number;
  }>>`
    WITH monthly AS (
      SELECT LEFT("entryDate", 7) AS month,
             COUNT(*)::int AS "entryCount",
             MAX("entryDate") AS "latestDate"
      FROM "JournalEntry"
      WHERE "userId" = ${userId}
      GROUP BY LEFT("entryDate", 7)
    )
    SELECT monthly.month, monthly."entryCount",
           entry.title, entry.content, entry.color,
           image.id AS "imageId", image."originalName" AS "imageName",
           COALESCE(image.total, 0) AS "imageCount",
           (SELECT COUNT(*)::int FROM "JournalEntryAttachment"
            WHERE "journalEntryId" = entry.id) AS "attachmentCount"
    FROM monthly
    JOIN "JournalEntry" AS entry ON entry."userId" = ${userId}
                                AND entry."entryDate" = monthly."latestDate"
    LEFT JOIN LATERAL (
      SELECT id, "originalName", COUNT(*) OVER ()::int AS total
      FROM "JournalEntryImage"
      WHERE "journalEntryId" = entry.id
      ORDER BY "createdAt", id
      LIMIT 1
    ) AS image ON true
    ORDER BY monthly.month DESC
  `;

  return months.map(({ month, entryCount, title, content, color, imageId, imageName, imageCount, attachmentCount }) => ({
    month,
    entryCount,
    latestEntry: {
      title,
      content,
      color,
      image: imageId !== null && imageName !== null ? { id: imageId, originalName: imageName } : null,
      imageCount,
      attachmentCount
    }
  }));
}
