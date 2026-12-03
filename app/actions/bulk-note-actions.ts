"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { deleteStoredAttachments } from "@/lib/notes/attachments";
import { NOTE_COLORS } from "@/lib/notes/colors";
import { deleteStoredImages } from "@/lib/notes/images";

const MAX_BULK_NOTES = 500;
const allowedColors = new Set<string>(NOTE_COLORS.map((color) => color.value));

export type BulkNoteOperation =
  | { type: "pin"; value: boolean }
  | { type: "archive"; value: boolean }
  | { type: "trash" }
  | { type: "restore" }
  | { type: "color"; color: string }
  | { type: "addLabel"; labelId: string };

export type BulkNoteResult = { ok: true; count: number } | { ok: false; error: string };

function normalizeIds(noteIds: unknown) {
  if (!Array.isArray(noteIds)) return null;
  const ids = [...new Set(noteIds.filter((id): id is string => typeof id === "string" && id.length > 0))];
  if (ids.length === 0 || ids.length > MAX_BULK_NOTES) return null;
  return ids;
}

function revalidateNotes() {
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/trash");
  revalidatePath("/labels/[label]", "page");
}

export async function bulkUpdateNotes(noteIds: string[], operation: BulkNoteOperation): Promise<BulkNoteResult> {
  const userId = await requireUserId();
  const ids = normalizeIds(noteIds);
  if (!ids) return { ok: false, error: "INVALID_SELECTION" };

  const activeNotes = { id: { in: ids }, userId, isDeleted: false };
  let count = 0;

  switch (operation.type) {
    case "pin":
      ({ count } = await prisma.note.updateMany({
        where: activeNotes,
        data: { isPinned: operation.value, ...(operation.value ? { isArchived: false } : {}) }
      }));
      break;
    case "archive":
      ({ count } = await prisma.note.updateMany({
        where: activeNotes,
        data: { isArchived: operation.value, ...(operation.value ? { isPinned: false } : {}) }
      }));
      break;
    case "trash":
      ({ count } = await prisma.note.updateMany({
        where: activeNotes,
        data: { isDeleted: true, isArchived: false, isPinned: false }
      }));
      break;
    case "restore":
      ({ count } = await prisma.note.updateMany({
        where: { id: { in: ids }, userId, isDeleted: true },
        data: { isDeleted: false }
      }));
      break;
    case "color":
      if (!allowedColors.has(operation.color)) return { ok: false, error: "INVALID_COLOR" };
      ({ count } = await prisma.note.updateMany({
        where: activeNotes,
        data: { color: operation.color }
      }));
      break;
    case "addLabel": {
      const label = await prisma.label.findFirst({
        where: { id: operation.labelId, userId },
        select: { id: true }
      });
      if (!label) return { ok: false, error: "INVALID_LABEL" };

      const notes = await prisma.note.findMany({ where: activeNotes, select: { id: true } });
      ({ count } = await prisma.noteLabel.createMany({
        data: notes.map((note) => ({ noteId: note.id, labelId: label.id })),
        skipDuplicates: true
      }));
      break;
    }
    default:
      return { ok: false, error: "INVALID_OPERATION" };
  }

  revalidateNotes();
  return { ok: true, count };
}

export async function bulkHardDeleteNotes(noteIds: string[]): Promise<BulkNoteResult> {
  const userId = await requireUserId();
  const ids = normalizeIds(noteIds);
  if (!ids) return { ok: false, error: "INVALID_SELECTION" };

  const where = { id: { in: ids }, userId, isDeleted: true };
  const notes = await prisma.note.findMany({
    where,
    select: {
      images: { select: { storageName: true } },
      attachments: { select: { storageName: true } }
    }
  });
  const { count } = await prisma.note.deleteMany({ where });

  await deleteStoredImages(notes.flatMap((note) => note.images.map((image) => image.storageName)));
  await deleteStoredAttachments(notes.flatMap((note) => note.attachments.map((attachment) => attachment.storageName)));

  revalidateNotes();
  return { ok: true, count };
}
