import { Prisma } from "@prisma/client";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";
import { getSearchVariations } from "@/lib/utils/search";
import type { LabelWithNoteCount, NoteWithLabels } from "@/types/note";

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

export async function getLabelsForUser(userId: string): Promise<LabelWithNoteCount[]> {
  await initializeDefaultLabels(userId);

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
}

export async function getLabels(): Promise<LabelWithNoteCount[]> {
  const userId = await requireUserId();
  return getLabelsForUser(userId);
}

type GetNotesOptions = {
  mode: "active" | "archive" | "trash" | "label";
  query?: string;
  label?: string;
};

export async function getNotes({ mode, query, label }: GetNotesOptions): Promise<NoteWithLabels[]> {
  const userId = await requireUserId();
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

  const notes = await prisma.note.findMany({
    where,
    include: noteInclude,
    orderBy: [
      { isPinned: "desc" },
      { position: "asc" },
      { updatedAt: "desc" }
    ]
  });

  return notes.map(mapNote);
}
