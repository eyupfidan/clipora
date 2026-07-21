import { Prisma } from "@prisma/client";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { initializeDefaultLabels } from "@/lib/notes/default-labels";
import type { LabelSummary, NoteWithLabels } from "@/types/note";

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

export async function getLabelsForUser(userId: string): Promise<LabelSummary[]> {
  await initializeDefaultLabels(userId);

  return prisma.label.findMany({
    where: { userId },
    orderBy: { name: "asc" }
  });
}

export async function getLabels(): Promise<LabelSummary[]> {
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
    where.OR = [
      { title: { contains: trimmedQuery, mode: "insensitive" } },
      { content: { contains: trimmedQuery, mode: "insensitive" } }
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
