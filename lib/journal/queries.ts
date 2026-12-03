import { prisma } from "@/lib/database/prisma";
import { requireUserId } from "@/lib/auth/current-user";
import { getNextMonth, isValidMonth } from "@/lib/journal/date";
import { getSearchVariations } from "@/lib/utils/search";
import { addDays, computeStreaks, getOnThisDayDates } from "@/lib/journal/insights";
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
      mood: true,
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

export type JournalInsights = {
  today: string;
  currentStreak: number;
  longestStreak: number;
  totalEntries: number;
  activity: Array<{ date: string; mood: number | null }>;
  onThisDay: Array<{ id: string; entryDate: string; title: string; content: string; mood: number | null }>;
};

export async function getJournalInsights(): Promise<JournalInsights> {
  const userId = await requireUserId();
  const today = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const entries = await prisma.journalEntry.findMany({
    where: { userId },
    select: { id: true, entryDate: true, mood: true },
    orderBy: { entryDate: "asc" }
  });

  const entryDates = entries.map((entry) => entry.entryDate);
  const { current, longest } = computeStreaks(entryDates, today);
  const activityStart = addDays(today, -371);
  const onThisDayDates = getOnThisDayDates(today, entryDates).slice(0, 5);
  const onThisDay = onThisDayDates.length
    ? await prisma.journalEntry.findMany({
        where: { userId, entryDate: { in: onThisDayDates } },
        select: { id: true, entryDate: true, title: true, content: true, mood: true },
        orderBy: { entryDate: "desc" }
      })
    : [];

  return {
    today,
    currentStreak: current,
    longestStreak: longest,
    totalEntries: entries.length,
    activity: entries
      .filter((entry) => entry.entryDate >= activityStart && entry.entryDate <= today)
      .map((entry) => ({ date: entry.entryDate, mood: entry.mood })),
    onThisDay: onThisDay.map((entry) => ({ ...entry, content: entry.content.slice(0, 280) }))
  };
}
