import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  BLOCKED_NOTE_ATTACHMENT_EXTENSIONS,
  BLOCKED_NOTE_ATTACHMENT_TYPES,
  MAX_NOTE_ATTACHMENTS,
  MAX_NOTE_ATTACHMENT_SIZE
} from "@/lib/notes/attachment-constants";

const attachmentDirectory = path.join(process.cwd(), "data", "attachments");

function getStoredAttachmentPath(storageName: string) {
  return path.join(attachmentDirectory, path.basename(storageName));
}

export type StagedNoteAttachment = {
  storageName: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export function getAttachmentFiles(formData?: FormData) {
  if (!formData) return [];
  return formData
    .getAll("attachments")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

export function isBlockedAttachment(file: File) {
  const extension = path.extname(file.name).toLocaleLowerCase("en-US");
  return BLOCKED_NOTE_ATTACHMENT_EXTENSIONS.includes(extension as (typeof BLOCKED_NOTE_ATTACHMENT_EXTENSIONS)[number]) ||
    BLOCKED_NOTE_ATTACHMENT_TYPES.includes(file.type as (typeof BLOCKED_NOTE_ATTACHMENT_TYPES)[number]);
}

export function validateAttachmentFiles(files: File[], retainedAttachmentCount = 0) {
  if (retainedAttachmentCount + files.length > MAX_NOTE_ATTACHMENTS) {
    return `A note can contain up to ${MAX_NOTE_ATTACHMENTS} files.`;
  }

  for (const file of files) {
    if (isBlockedAttachment(file)) return "This file type is not allowed.";
    if (file.size > MAX_NOTE_ATTACHMENT_SIZE) return "Each file must be 10 MB or smaller.";
  }

  return null;
}

export async function stageNoteAttachments(files: File[]): Promise<StagedNoteAttachment[]> {
  if (files.length === 0) return [];
  await mkdir(attachmentDirectory, { recursive: true });
  const staged: StagedNoteAttachment[] = [];

  try {
    for (const file of files) {
      const storageName = randomUUID();
      await writeFile(getStoredAttachmentPath(storageName), Buffer.from(await file.arrayBuffer()));
      staged.push({
        storageName,
        originalName: file.name.slice(0, 255) || "file",
        mimeType: file.type || "application/octet-stream",
        size: file.size
      });
    }
  } catch (error) {
    await deleteStoredAttachments(staged.map((attachment) => attachment.storageName));
    throw error;
  }

  return staged;
}

export async function readStoredAttachment(storageName: string) {
  return readFile(getStoredAttachmentPath(storageName));
}

export async function deleteStoredAttachments(storageNames: string[]) {
  await Promise.all(storageNames.map((storageName) =>
    rm(getStoredAttachmentPath(path.basename(storageName)), { force: true }).catch(() => undefined)
  ));
}
