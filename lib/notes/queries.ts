import { cache } from "react";
import { Prisma } from "@prisma/client";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";
import { getSearchVariations } from "@/lib/utils/search";
import type { LabelWithNoteCount, NoteCardSummary, NotesScope, NoteWithLabels } from "@/types/note";

const noteInclude = {
  labels: {
    include: {
      label: true
    },
    orderBy: {
      label: {
        name: "asc"
      }
    }
  },
  images: {
    orderBy: {
      createdAt: "asc"
    }
  },
  attachments: {
    orderBy: {
      createdAt: "asc"
    }
  }
} satisfies Prisma.NoteInclude;

function mapNote(note: Prisma.NoteGetPayload<{ include: typeof noteInclude }>): NoteWithLabels {
  return {
    ...note,
    labels: note.labels.map((entry) => entry.label)
  };
}

export const getLabelsForUser = cache(async (userId: string): Promise<LabelWithNoteCount[]> => {
  const uninitialized = await prisma.user.findUnique({
    where: { id: userId, defaultLabelsInitialized: false },
    select: { id: true }
  });
  if (uninitialized) await initializeDefaultLabels(userId);

  const labels = await prisma.label.findMany({
    where: { userId },
    orderBy: [
      { position: "asc" },
      { createdAt: "asc" },
      { name: "asc" }
    ],
    include: {
      _count: {
        select: {
          notes: {
            where: {
              note: { isDeleted: false }
            }
          }
        }
      }
    }
  });

  return labels.map(({ _count, ...label }) => ({
    ...label,
    noteCount: _count.notes
  }));
});

export async function getLabels(): Promise<LabelWithNoteCount[]> {
  const userId = await requireUserId();
  return getLabelsForUser(userId);
}

const notesPageSize = 40;
export const noteBoardOrder = [
  { isPinned: "desc" },
  { position: "asc" },
  { updatedAt: "desc" },
  { id: "asc" }
] satisfies Prisma.NoteOrderByWithRelationInput[];

export function getNoteBoardFilter(userId: string, { mode, query, label }: NotesScope) {
  const trimmedQuery = query?.trim();
  const where: Prisma.NoteWhereInput = { userId };

  if (mode === "active") {
    where.isDeleted = false;
    where.isArchived = false;
    where.showOnHomepage = true;
  }

  if (mode === "archive") {
    where.isDeleted = false;
    where.isArchived = true;
  }

  if (mode === "trash") {
    where.isDeleted = true;
  }

  if (mode === "label") {
    where.isDeleted = false;
    where.labels = {
      some: {
        label: {
          name: label
        }
      }
    };
  }

  if (trimmedQuery) {
    const variations = getSearchVariations(trimmedQuery);
    where.OR = [
      ...variations.map((v) => ({ title: { contains: v, mode: "insensitive" as const } })),
      ...variations.map((v) => ({ content: { contains: v, mode: "insensitive" as const } }))
    ];
  }

  return where;
}

export async function getNotes(scope: NotesScope, requestedLimit?: string) {
  const userId = await requireUserId();
  const parsed = Number(requestedLimit);
  const limit = Number.isSafeInteger(parsed) && parsed >= notesPageSize
    ? Math.min(parsed, 2_147_483_646)
    : notesPageSize;

  const rows = await prisma.note.findMany({
    where: getNoteBoardFilter(userId, scope),
    orderBy: noteBoardOrder,
    take: limit + 1,
    select: {
      id: true,
      title: true,
      content: true,
      color: true,
      isPinned: true,
      isArchived: true,
      isDeleted: true,
      labels: {
        select: { label: { select: { id: true, name: true } } },
        orderBy: { label: { name: "asc" } }
      },
      images: {
        select: { id: true, originalName: true },
        orderBy: { createdAt: "asc" }
      },
      attachments: {
        select: { id: true, originalName: true, size: true },
        orderBy: { createdAt: "asc" }
      }
    }
  });

  const notes: NoteCardSummary[] = rows.slice(0, limit).map(({ labels, ...note }) => ({
    ...note,
    labels: labels.map(({ label }) => label)
  }));
  return {
    notes,
    nextLimit: rows.length > limit ? limit + notesPageSize : null
  };
}

export async function getNoteForUser(userId: string, id: string) {
  const note = await prisma.note.findUnique({
    where: { id, userId },
    include: noteInclude
  });

  return note ? mapNote(note) : null;
}
