"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { DEFAULT_NOTE_COLOR } from "@/lib/notes/colors";
import type { NoteMutationInput } from "@/types/note";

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

  for (const name of names) {
    const label = await prisma.label.upsert({
      where: { userId_name: { userId, name } },
      update: {},
      create: { name, userId }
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

export async function createNote(input: NoteMutationInput) {
  const userId = await requireUserId();
  const title = normalizeText(input.title);
  const content = normalizeText(input.content);

  if (!title && !content) {
    return { ok: false, error: "Title or content is required." };
  }

  const labels = await ensureLabels(userId, input.labelNames);

  const note = await prisma.note.create({
    data: {
      userId,
      title,
      content,
      color: input.color || DEFAULT_NOTE_COLOR,
      isPinned: Boolean(input.isPinned),
      isArchived: Boolean(input.isArchived),
      labels: {
        create: labels.map((label) => ({
          label: {
            connect: { id: label.id }
          }
        }))
      }
    }
  });

  revalidateAll();
  return { ok: true, noteId: note.id };
}

export async function updateNote(id: string, input: NoteMutationInput) {
  const userId = await requireUserId();
  const title = normalizeText(input.title);
  const content = normalizeText(input.content);

  if (!title && !content) {
    return { ok: false, error: "Empty notes cannot be saved." };
  }

  const note = await prisma.note.findFirst({
    where: { id, userId },
    select: { id: true }
  });

  if (!note) {
    return { ok: false, error: "Note not found." };
  }

  const labels = await ensureLabels(userId, input.labelNames);
  const data: Prisma.NoteUpdateInput = {
    title,
    content,
    color: input.color || DEFAULT_NOTE_COLOR,
    isPinned: input.isPinned,
    isArchived: input.isArchived,
    isDeleted: input.isDeleted,
    labels: {
      deleteMany: {},
      create: labels.map((label) => ({
        label: {
          connect: { id: label.id }
        }
      }))
    }
  };

  await prisma.note.update({
    where: { id },
    data
  });

  revalidateAll();
  return { ok: true };
}

export async function createLabel(name: string) {
  const userId = await requireUserId();
  const normalizedName = normalizeText(name);

  if (!normalizedName) {
    return { ok: false, error: "Label name cannot be empty." };
  }

  try {
    await prisma.label.create({
      data: { name: normalizedName, userId }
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

  await prisma.note.deleteMany({
    where: { id, userId }
  });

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
    data: { content }
  });

  revalidateAll();
  return { ok: true };
}
