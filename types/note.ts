export type LabelSummary = {
  id: string;
  name: string;
  icon: string | null;
  createdAt: Date;
};

export type NoteImageSummary = {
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
  position: number;
  createdAt: Date;
  updatedAt: Date;
  labels: LabelSummary[];
  images: NoteImageSummary[];
};

export type NoteMutationInput = {
  title?: string;
  content?: string;
  color?: string;
  isPinned?: boolean;
  isArchived?: boolean;
  isDeleted?: boolean;
  labelNames?: string[];
  imageIds?: string[];
};

export type NotesViewMode = "grid" | "list";
