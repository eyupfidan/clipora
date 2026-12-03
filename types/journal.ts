import type { NoteAttachmentSummary, NoteImageSummary } from "@/types/note";

export type JournalEntrySummary = {
  id: string;
  entryDate: string;
  title: string;
  content: string;
  color: string;
  mood: number | null;
  createdAt: Date;
  updatedAt: Date;
  images: NoteImageSummary[];
  attachments: NoteAttachmentSummary[];
};

export type JournalMonthSummary = {
  month: string;
  entryCount: number;
  latestEntry: Pick<JournalEntrySummary, "title" | "content" | "color"> & {
    image: Pick<NoteImageSummary, "id" | "originalName"> | null;
    imageCount: number;
    attachmentCount: number;
  };
};

export type JournalEntryInput = {
  entryDate: string;
  title?: string;
  content?: string;
  color?: string;
  mood?: number | null;
  imageIds?: string[];
  attachmentIds?: string[];
};
