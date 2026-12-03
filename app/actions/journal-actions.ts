"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { isValidEntryDate } from "@/lib/journal/date";
import { normalizeMood } from "@/lib/journal/mood";
import {
  deleteStoredAttachments,
  getAttachmentFiles,
  stageNoteAttachments,
  validateAttachmentFiles
} from "@/lib/notes/attachments";
import {
  deleteStoredImages,
  getImageFiles,
  stageNoteImages,
  validateImageFiles
} from "@/lib/notes/images";
import type { JournalEntryInput } from "@/types/journal";

const DEFAULT_JOURNAL_COLOR = "#fffdf7";

function normalizeEntry(input: JournalEntryInput) {
  return {
    entryDate: input.entryDate.trim(),
    title: input.title?.trim() ?? "",
    content: input.content?.trim() ?? "",
    color: input.color || DEFAULT_JOURNAL_COLOR,
    mood: normalizeMood(input.mood)
  };
}

function revalidateJournal(entryDate?: string) {
  revalidatePath("/journal");
  if (entryDate) revalidatePath(`/journal/${entryDate.slice(0, 7)}`);
}

function isDuplicateDateError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createJournalEntry(
  input: JournalEntryInput,
  imageFormData?: FormData,
  attachmentFormData?: FormData
) {
  const userId = await requireUserId();
  const entry = normalizeEntry(input);
  const imageFiles = getImageFiles(imageFormData);
  const attachmentFiles = getAttachmentFiles(attachmentFormData);

  if (!isValidEntryDate(entry.entryDate)) return { ok: false, error: "INVALID_DATE" };
  if (!entry.title && !entry.content && imageFiles.length === 0 && attachmentFiles.length === 0) {
    return { ok: false, error: "EMPTY_ENTRY" };
  }
  if (validateImageFiles(imageFiles) || validateAttachmentFiles(attachmentFiles)) {
    return { ok: false, error: "INVALID_FILE" };
  }

  let stagedImages = [] as Awaited<ReturnType<typeof stageNoteImages>>;
  let stagedAttachments = [] as Awaited<ReturnType<typeof stageNoteAttachments>>;

  try {
    stagedImages = await stageNoteImages(imageFiles);
    stagedAttachments = await stageNoteAttachments(attachmentFiles);
    const created = await prisma.journalEntry.create({
      data: {
        ...entry,
        userId,
        images: { create: stagedImages },
        attachments: { create: stagedAttachments }
      }
    });
    revalidateJournal(entry.entryDate);
    return { ok: true, entryId: created.id };
  } catch (error) {
    await deleteStoredImages(stagedImages.map((image) => image.storageName));
    await deleteStoredAttachments(stagedAttachments.map((attachment) => attachment.storageName));
    if (isDuplicateDateError(error)) return { ok: false, error: "DUPLICATE_DATE" };
    console.error("[journal] Failed to save entry", error);
    return { ok: false, error: "SAVE_FAILED" };
  }
}

export async function updateJournalEntry(
  id: string,
  input: JournalEntryInput,
  imageFormData?: FormData,
  attachmentFormData?: FormData
) {
  const userId = await requireUserId();
  const entry = normalizeEntry(input);
  const imageFiles = getImageFiles(imageFormData);
  const attachmentFiles = getAttachmentFiles(attachmentFormData);
  const current = await prisma.journalEntry.findFirst({
    where: { id, userId },
    select: {
      entryDate: true,
      images: { select: { id: true, storageName: true } },
      attachments: { select: { id: true, storageName: true } }
    }
  });

  if (!current) return { ok: false, error: "NOT_FOUND" };
  if (!isValidEntryDate(entry.entryDate)) return { ok: false, error: "INVALID_DATE" };

  const requestedImageIds = input.imageIds ?? current.images.map((image) => image.id);
  const retainedImageIds = current.images
    .filter((image) => requestedImageIds.includes(image.id))
    .map((image) => image.id);
  const removedImages = current.images.filter((image) => !retainedImageIds.includes(image.id));
  const requestedAttachmentIds = input.attachmentIds ?? current.attachments.map((attachment) => attachment.id);
  const retainedAttachmentIds = current.attachments
    .filter((attachment) => requestedAttachmentIds.includes(attachment.id))
    .map((attachment) => attachment.id);
  const removedAttachments = current.attachments.filter(
    (attachment) => !retainedAttachmentIds.includes(attachment.id)
  );

  if (
    !entry.title &&
    !entry.content &&
    retainedImageIds.length + imageFiles.length === 0 &&
    retainedAttachmentIds.length + attachmentFiles.length === 0
  ) {
    return { ok: false, error: "EMPTY_ENTRY" };
  }
  if (
    validateImageFiles(imageFiles, retainedImageIds.length) ||
    validateAttachmentFiles(attachmentFiles, retainedAttachmentIds.length)
  ) {
    return { ok: false, error: "INVALID_FILE" };
  }

  let stagedImages = [] as Awaited<ReturnType<typeof stageNoteImages>>;
  let stagedAttachments = [] as Awaited<ReturnType<typeof stageNoteAttachments>>;

  try {
    stagedImages = await stageNoteImages(imageFiles);
    stagedAttachments = await stageNoteAttachments(attachmentFiles);
    await prisma.journalEntry.update({
      where: { id },
      data: {
        ...entry,
        images: {
          deleteMany: removedImages.map((image) => ({ id: image.id })),
          create: stagedImages
        },
        attachments: {
          deleteMany: removedAttachments.map((attachment) => ({ id: attachment.id })),
          create: stagedAttachments
        }
      }
    });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((image) => image.storageName));
    await deleteStoredAttachments(stagedAttachments.map((attachment) => attachment.storageName));
    if (isDuplicateDateError(error)) return { ok: false, error: "DUPLICATE_DATE" };
    console.error("[journal] Failed to save entry", error);
    return { ok: false, error: "SAVE_FAILED" };
  }

  await deleteStoredImages(removedImages.map((image) => image.storageName));
  await deleteStoredAttachments(removedAttachments.map((attachment) => attachment.storageName));
  revalidateJournal(current.entryDate);
  revalidateJournal(entry.entryDate);
  return { ok: true };
}

export async function deleteJournalEntry(id: string) {
  const userId = await requireUserId();
  const entry = await prisma.journalEntry.findFirst({
    where: { id, userId },
    select: {
      entryDate: true,
      images: { select: { storageName: true } },
      attachments: { select: { storageName: true } }
    }
  });
  if (!entry) return { ok: false, error: "NOT_FOUND" };

  await prisma.journalEntry.delete({ where: { id } });
  await deleteStoredImages(entry.images.map((image) => image.storageName));
  await deleteStoredAttachments(entry.attachments.map((attachment) => attachment.storageName));
  revalidateJournal(entry.entryDate);
  return { ok: true };
}
