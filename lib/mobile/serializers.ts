import type { Prisma } from "@prisma/client";

export const mobileNoteInclude = {
  labels: { include: { label: true }, orderBy: { label: { name: "asc" as const } } },
  images: { orderBy: { createdAt: "asc" as const } },
  attachments: { orderBy: { createdAt: "asc" as const } }
} satisfies Prisma.NoteInclude;

export const mobileJournalSelect = {
  id: true,
  entryDate: true,
  title: true,
  content: true,
  color: true,
  createdAt: true,
  updatedAt: true,
  images: { orderBy: { createdAt: "asc" as const } },
  attachments: { orderBy: { createdAt: "asc" as const } }
} satisfies Prisma.JournalEntrySelect;

type MobileNoteRecord = Prisma.NoteGetPayload<{ include: typeof mobileNoteInclude }>;
type MobileJournalRecord = Prisma.JournalEntryGetPayload<{ select: typeof mobileJournalSelect }>;

function mediaPath(id: string, kind: string) {
  return `/api/mobile/media/${id}?kind=${kind}`;
}

function imageDTO(image: { id: string; originalName: string; mimeType: string; size: number; createdAt: Date }, kind: string) {
  return { ...image, createdAt: image.createdAt.toISOString(), url: mediaPath(image.id, kind), thumbnailUrl: `${mediaPath(image.id, kind)}&variant=thumbnail` };
}

function attachmentDTO(file: { id: string; originalName: string; mimeType: string; size: number; createdAt: Date }, kind: string) {
  return { ...file, createdAt: file.createdAt.toISOString(), url: mediaPath(file.id, kind) };
}

export function noteDTO(note: MobileNoteRecord) {
  return {
    ...note,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
    labels: note.labels.map(({ label }) => ({ ...label, createdAt: label.createdAt.toISOString() })),
    images: note.images.map((image) => imageDTO(image, "note-image")),
    attachments: note.attachments.map((file) => attachmentDTO(file, "note-attachment"))
  };
}

export function journalDTO(entry: MobileJournalRecord) {
  return {
    ...entry,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    images: entry.images.map((image) => imageDTO(image, "journal-image")),
    attachments: entry.attachments.map((file) => attachmentDTO(file, "journal-attachment"))
  };
}
