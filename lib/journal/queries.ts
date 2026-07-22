import { prisma } from "@/lib/database/prisma";
import { requireUserId } from "@/lib/auth/current-user";
import { getNextMonth, isValidMonth } from "@/lib/journal/date";
import type { JournalEntrySummary, JournalMonthSummary } from "@/types/journal";

export async function getJournalEntries(month?: string): Promise<JournalEntrySummary[]> {
  const userId = await requireUserId();

  if (month && !isValidMonth(month)) return [];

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
        : {})
    },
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
  const entries = await getJournalEntries();
  const months = new Map<string, JournalMonthSummary>();

  for (const entry of entries) {
    const month = entry.entryDate.slice(0, 7);
    const existing = months.get(month);

    if (existing) {
      existing.entryCount += 1;
    } else {
      months.set(month, {
        month,
        entryCount: 1,
        latestEntry: entry
      });
    }
  }

  return Array.from(months.values());
}
