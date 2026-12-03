export type LabelSummary = {
  id: string;
  name: string;
  icon: string | null;
  position: number;
  createdAt: Date;
};

export type LabelWithNoteCount = LabelSummary & {
  noteCount: number;
};

export type NoteImageSummary = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
};

export type NoteAttachmentSummary = {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
};

export type NoteWithLabels = {
  id: string;
  title: string;
  content: string;
  color: string;
  isPinned: boolean;
  isArchived: boolean;
  isDeleted: boolean;
  showOnHomepage: boolean;
  position: number;
  version?: number;
  createdAt: Date;
  updatedAt: Date;
  labels: LabelSummary[];
  images: NoteImageSummary[];
  attachments: NoteAttachmentSummary[];
};

export type NoteMutationInput = {
  title?: string;
  content?: string;
  color?: string;
  isPinned?: boolean;
  isArchived?: boolean;
  isDeleted?: boolean;
  showOnHomepage?: boolean;
  labelNames?: string[];
  imageIds?: string[];
  attachmentIds?: string[];
  expectedVersion?: number;
};

export type NotesViewMode = "grid" | "list";

export type NoteCardSummary = Pick<
  NoteWithLabels,
  "id" | "title" | "content" | "color" | "isPinned" | "isArchived" | "isDeleted"
> & {
  labels: Pick<LabelSummary, "id" | "name">[];
  images: Pick<NoteImageSummary, "id" | "originalName">[];
  attachments: Pick<NoteAttachmentSummary, "id" | "originalName" | "size">[];
};

export type NotesScope = {
  mode: "active" | "archive" | "trash" | "label";
  query?: string;
  label?: string;
};
