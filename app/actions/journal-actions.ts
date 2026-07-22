"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { isValidEntryDate } from "@/lib/journal/date";
import type { JournalEntryInput } from "@/types/journal";

function normalizeEntry(input: JournalEntryInput) {
  return {
    entryDate: input.entryDate.trim(),
    title: input.title?.trim() ?? "",
    content: input.content?.trim() ?? ""
  };
}

function revalidateJournal(entryDate?: string) {
  revalidatePath("/journal");
  if (entryDate) revalidatePath(`/journal/${entryDate.slice(0, 7)}`);
}

export async function createJournalEntry(input: JournalEntryInput) {
  const userId = await requireUserId();
  const entry = normalizeEntry(input);

  if (!isValidEntryDate(entry.entryDate)) {
    return { ok: false, error: "INVALID_DATE" };
  }
  if (!entry.title && !entry.content) {
    return { ok: false, error: "EMPTY_ENTRY" };
  }

  try {
    const created = await prisma.journalEntry.create({
      data: { ...entry, userId }
    });
    revalidateJournal(entry.entryDate);
    return { ok: true, entryId: created.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "DUPLICATE_DATE" };
    }
    throw error;
  }
}

export async function updateJournalEntry(id: string, input: JournalEntryInput) {
  const userId = await requireUserId();
  const entry = normalizeEntry(input);

  if (!isValidEntryDate(entry.entryDate)) {
    return { ok: false, error: "INVALID_DATE" };
  }
  if (!entry.title && !entry.content) {
    return { ok: false, error: "EMPTY_ENTRY" };
  }

  const current = await prisma.journalEntry.findFirst({
    where: { id, userId },
    select: { entryDate: true }
  });
  if (!current) return { ok: false, error: "NOT_FOUND" };

  try {
    await prisma.journalEntry.update({
      where: { id },
      data: entry
    });
    revalidateJournal(current.entryDate);
    revalidateJournal(entry.entryDate);
    return { ok: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "DUPLICATE_DATE" };
    }
    throw error;
  }
}

export async function deleteJournalEntry(id: string) {
  const userId = await requireUserId();
  const entry = await prisma.journalEntry.findFirst({
    where: { id, userId },
    select: { entryDate: true }
  });
  if (!entry) return { ok: false, error: "NOT_FOUND" };

  await prisma.journalEntry.delete({ where: { id } });
  revalidateJournal(entry.entryDate);
  return { ok: true };
}
