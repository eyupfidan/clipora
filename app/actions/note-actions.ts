"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { DEFAULT_NOTE_COLOR } from "@/lib/notes/colors";
import { restoreMissingDefaultLabels } from "@/lib/notes/default-labels";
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
import { getNoteBoardFilter, getNoteForUser, noteBoardOrder } from "@/lib/notes/queries";
import type { NoteMutationInput, NotesScope } from "@/types/note";

function normalizeText(value?: string) {
  return value?.trim() ?? "";
}

function normalizeLabels(labelNames?: string[]) {
  const seen = new Set<string>();
  return (labelNames ?? [])
    .map((name) => name.trim())
    .filter(Boolean)
    .filter((name) => {
      const key = name.toLocaleLowerCase("tr-TR");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

async function ensureLabels(userId: string, labelNames?: string[]) {
  const names = normalizeLabels(labelNames);
  const labels = [];
  const lastLabel = await prisma.label.findFirst({
    where: { userId },
    orderBy: { position: "desc" },
    select: { position: true }
  });
  let nextPosition = (lastLabel?.position ?? -1) + 1;

  for (const name of names) {
    const label = await prisma.label.upsert({
      where: { userId_name: { userId, name } },
      update: {},
      create: { name, userId, position: nextPosition++ }
    });
    labels.push(label);
  }

  return labels;
}

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath("/trash");
  revalidatePath("/labels/[label]", "page");
}

export async function createNote(input: NoteMutationInput, imageFormData?: FormData, attachmentFormData?: FormData) {
  const userId = await requireUserId();
  const title = normalizeText(input.title);
  const content = normalizeText(input.content);
  const imageFiles = getImageFiles(imageFormData);
  const attachmentFiles = getAttachmentFiles(attachmentFormData);
  const imageError = validateImageFiles(imageFiles);
  const attachmentError = validateAttachmentFiles(attachmentFiles);

  if (imageError) return { ok: false, error: imageError };
  if (attachmentError) return { ok: false, error: attachmentError };

  if (!title && !content && imageFiles.length === 0 && attachmentFiles.length === 0) {
    return { ok: false, error: "Title or content is required." };
  }

  const labels = await ensureLabels(userId, input.labelNames);
  let stagedImages = [] as Awaited<ReturnType<typeof stageNoteImages>>;
  let stagedAttachments = [] as Awaited<ReturnType<typeof stageNoteAttachments>>;

  try {
    stagedImages = await stageNoteImages(imageFiles);
    stagedAttachments = await stageNoteAttachments(attachmentFiles);
    const note = await prisma.note.create({
      data: {
        userId,
        title,
        content,
        color: input.color || DEFAULT_NOTE_COLOR,
        isPinned: Boolean(input.isPinned),
        isArchived: Boolean(input.isArchived),
        showOnHomepage: labels.length === 0 ? true : (input.showOnHomepage ?? true),
        labels: {
          create: labels.map((label) => ({
            label: {
              connect: { id: label.id }
            }
          }))
        },
        images: {
          create: stagedImages
        },
        attachments: {
          create: stagedAttachments
        }
      }
    });

    revalidateAll();
    return { ok: true, noteId: note.id };
  } catch (error) {
    console.error("[notes] Failed to save files", error);
    await deleteStoredImages(stagedImages.map((image) => image.storageName));
    await deleteStoredAttachments(stagedAttachments.map((attachment) => attachment.storageName));
    return { ok: false, error: "Files could not be saved." };
  }
}

export async function updateNote(id: string, input: NoteMutationInput, imageFormData?: FormData, attachmentFormData?: FormData) {
  const userId = await requireUserId();
  const title = normalizeText(input.title);
  const content = normalizeText(input.content);
  const imageFiles = getImageFiles(imageFormData);
  const attachmentFiles = getAttachmentFiles(attachmentFormData);

  const note = await prisma.note.findFirst({
    where: { id, userId },
    select: {
      id: true,
      version: true,
      images: { select: { id: true, storageName: true } },
      attachments: { select: { id: true, storageName: true } }
    }
  });

  if (!note) {
    return { ok: false, error: "Note not found." };
  }

  const expectedVersion = Number.isInteger(input.expectedVersion) ? input.expectedVersion : undefined;
  if (expectedVersion !== undefined && note.version !== expectedVersion) {
    return { ok: false, error: "CONFLICT", currentVersion: note.version };
  }

  const requestedImageIds = input.imageIds ?? note.images.map((image) => image.id);
  const retainedImageIds = note.images
    .filter((image) => requestedImageIds.includes(image.id))
    .map((image) => image.id);
  const removedImages = note.images.filter((image) => !retainedImageIds.includes(image.id));
  const imageError = validateImageFiles(imageFiles, retainedImageIds.length);
  const requestedAttachmentIds = input.attachmentIds ?? note.attachments.map((attachment) => attachment.id);
  const retainedAttachmentIds = note.attachments
    .filter((attachment) => requestedAttachmentIds.includes(attachment.id))
    .map((attachment) => attachment.id);
  const removedAttachments = note.attachments.filter((attachment) => !retainedAttachmentIds.includes(attachment.id));
  const attachmentError = validateAttachmentFiles(attachmentFiles, retainedAttachmentIds.length);

  if (imageError) return { ok: false, error: imageError };
  if (attachmentError) return { ok: false, error: attachmentError };

  if (!title && !content && retainedImageIds.length + imageFiles.length === 0 && retainedAttachmentIds.length + attachmentFiles.length === 0) {
    return { ok: false, error: "Empty notes cannot be saved." };
  }

  const labels = await ensureLabels(userId, input.labelNames);
  let stagedImages = [] as Awaited<ReturnType<typeof stageNoteImages>>;
  let stagedAttachments = [] as Awaited<ReturnType<typeof stageNoteAttachments>>;
  try {
    stagedImages = await stageNoteImages(imageFiles);
    stagedAttachments = await stageNoteAttachments(attachmentFiles);
  } catch (error) {
    console.error("[notes] Failed to save files", error);
    await deleteStoredImages(stagedImages.map((image) => image.storageName));
    await deleteStoredAttachments(stagedAttachments.map((attachment) => attachment.storageName));
    return { ok: false, error: "Files could not be saved." };
  }
  const data: Prisma.NoteUpdateInput = {
    title,
    content,
    color: input.color || DEFAULT_NOTE_COLOR,
    isPinned: input.isPinned,
    isArchived: input.isArchived,
    isDeleted: input.isDeleted,
    version: { increment: 1 },
    showOnHomepage: labels.length === 0 ? true : input.showOnHomepage,
    labels: {
      deleteMany: {},
      create: labels.map((label) => ({
        label: {
          connect: { id: label.id }
        }
      }))
    },
    images: {
      deleteMany: removedImages.map((image) => ({ id: image.id })),
      create: stagedImages
    },
    attachments: {
      deleteMany: removedAttachments.map((attachment) => ({ id: attachment.id })),
      create: stagedAttachments
    }
  };

  let updatedNote;
  try {
    updatedNote = await prisma.note.update({
      where: { id, ...(expectedVersion !== undefined ? { version: expectedVersion } : {}) },
      data,
      select: {
        updatedAt: true,
        version: true,
        images: {
          select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
          orderBy: { createdAt: "asc" }
        },
        attachments: {
          select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
          orderBy: { createdAt: "asc" }
        }
      }
    });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((image) => image.storageName));
    await deleteStoredAttachments(stagedAttachments.map((attachment) => attachment.storageName));
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      const latest = await prisma.note.findUnique({ where: { id }, select: { version: true } });
      return { ok: false, error: "CONFLICT", currentVersion: latest?.version };
    }
    throw error;
  }

  await deleteStoredImages(removedImages.map((image) => image.storageName));
  await deleteStoredAttachments(removedAttachments.map((attachment) => attachment.storageName));

  revalidateAll();
  return {
    ok: true,
    updatedAt: updatedNote.updatedAt,
    version: updatedNote.version,
    images: updatedNote.images,
    attachments: updatedNote.attachments,
  };
}

export async function createLabel(name: string) {
  const userId = await requireUserId();
  const normalizedName = normalizeText(name);

  if (!normalizedName) {
    return { ok: false, error: "Label name cannot be empty." };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const lastLabel = await transaction.label.findFirst({
        where: { userId },
        orderBy: { position: "desc" },
        select: { position: true }
      });

      await transaction.label.create({
        data: {
          name: normalizedName,
          userId,
          position: (lastLabel?.position ?? -1) + 1
        }
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "This label already exists." };
    }
    throw error;
  }

  revalidateAll();
  return { ok: true };
}

export async function restoreDefaultLabels() {
  const userId = await requireUserId();

  try {
    const restoredCount = await restoreMissingDefaultLabels(userId);
    revalidateAll();
    return { ok: true, restoredCount };
  } catch {
    return { ok: false, error: "Default labels could not be restored." };
  }
}

export async function deleteLabel(id: string) {
  const userId = await requireUserId();
  const result = await prisma.$transaction(async (transaction) => {
    const deleted = await transaction.label.deleteMany({
      where: { id, userId }
    });

    if (deleted.count > 0) {
      await transaction.note.updateMany({
        where: {
          userId,
          labels: { none: {} }
        },
        data: { showOnHomepage: true }
      });
    }

    return deleted;
  });

  if (result.count === 0) {
    return { ok: false, error: "Label not found." };
  }

  revalidateAll();
  return { ok: true };
}

export async function setNoteDeleted(id: string, isDeleted: boolean) {
  const userId = await requireUserId();

  await prisma.note.updateMany({
    where: { id, userId },
    data: {
      isDeleted,
      isArchived: isDeleted ? false : undefined
    }
  });

  revalidateAll();
  return { ok: true };
}

export async function hardDeleteNote(id: string) {
  const userId = await requireUserId();

  const images = await prisma.noteImage.findMany({
    where: { noteId: id, note: { userId } },
    select: { storageName: true }
  });
  const attachments = await prisma.noteAttachment.findMany({
    where: { noteId: id, note: { userId } },
    select: { storageName: true }
  });

  await prisma.note.deleteMany({
    where: { id, userId }
  });

  await deleteStoredImages(images.map((image) => image.storageName));
  await deleteStoredAttachments(attachments.map((attachment) => attachment.storageName));

  revalidateAll();
  return { ok: true };
}

export async function setNoteArchived(id: string, isArchived: boolean) {
  const userId = await requireUserId();

  await prisma.note.updateMany({
    where: { id, userId },
    data: {
      isArchived,
      isPinned: isArchived ? false : undefined
    }
  });

  revalidateAll();
  return { ok: true };
}

export async function setNotePinned(id: string, isPinned: boolean) {
  const userId = await requireUserId();

  await prisma.note.updateMany({
    where: { id, userId },
    data: {
      isPinned,
      isArchived: isPinned ? false : undefined
    }
  });

  revalidateAll();
  return { ok: true };
}

export async function setNoteContent(id: string, content: string) {
  const userId = await requireUserId();
  const note = await prisma.note.findUnique({
    where: { id },
    select: { title: true, userId: true }
  });

  if (!note || note.userId !== userId) {
    return { ok: false, error: "Note not found." };
  }

  if (!note.title.trim() && !content.trim()) {
    return { ok: false, error: "Empty notes cannot be saved." };
  }

  await prisma.note.update({
    where: { id },
    data: { content, version: { increment: 1 } }
  });

  revalidateAll();
  return { ok: true };
}

export async function reorderLabels(labelIds: string[]) {
  const userId = await requireUserId();
  const orderedIds = [...new Set(labelIds)];

  if (orderedIds.length !== labelIds.length) {
    return { ok: false, error: "Invalid label order." };
  }

  const userLabelCount = await prisma.label.count({
    where: { userId }
  });
  const ownedLabelCount = await prisma.label.count({
    where: {
      id: { in: orderedIds },
      userId
    }
  });

  if (
    orderedIds.length !== userLabelCount ||
    ownedLabelCount !== orderedIds.length
  ) {
    return { ok: false, error: "Label list has changed." };
  }

  await prisma.$transaction(
    orderedIds.map((id, position) =>
      prisma.label.updateMany({
        where: { id, userId },
        data: { position }
      })
    )
  );

  revalidateAll();
  return { ok: true };
}

export async function getNoteDetails(id: string) {
  return getNoteForUser(await requireUserId(), id);
}

export async function reorderNotes(
  noteIds: string[],
  scope: NotesScope,
  pinned?: boolean
) {
  const userId = await requireUserId();
  const orderedIds = new Set(noteIds);

  if (orderedIds.size !== noteIds.length) {
    return { ok: false, error: "Invalid note order." };
  }

  const saved = await prisma.$transaction(async (transaction) => {
    const notes = await transaction.note.findMany({
      where: {
        ...getNoteBoardFilter(userId, scope),
        ...(scope.mode === "active" ? { isPinned: pinned } : {})
      },
      orderBy: noteBoardOrder,
      select: { id: true, position: true }
    });
    const matchingIds = new Set(notes.map((note) => note.id));
    if (noteIds.some((id) => !matchingIds.has(id))) return false;

    // Keep unloaded cards in their existing order after the cards the user reordered.
    const remaining = notes.filter((note) => !orderedIds.has(note.id));
    let lastPosition = noteIds.length - 1;
    const updates = [
      ...noteIds.map((id, position) => ({ id, position, moved: true })),
      ...remaining.flatMap((note) => {
        const position = Math.max(note.position, lastPosition + 1);
        lastPosition = position;
        return position === note.position ? [] : [{ id: note.id, position, moved: false }];
      })
    ];

    // One statement avoids a round trip for each affected note.
    if (updates.length > 0) {
      await transaction.$executeRaw`
        UPDATE "Note" AS note
        SET "position" = reordered.position,
            "updatedAt" = CASE WHEN reordered.moved THEN CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
                               ELSE note."updatedAt" END
        FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb)
          AS reordered(id text, position integer, moved boolean)
        WHERE note.id = reordered.id AND note."userId" = ${userId}
      `;
    }
    return true;
  });

  if (!saved) return { ok: false, error: "Note not found." };
  revalidateAll();
  return { ok: true };
}
