import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ACCEPTED_NOTE_IMAGE_TYPES,
  MAX_NOTE_IMAGES,
  MAX_NOTE_IMAGE_SIZE
} from "@/lib/notes/image-constants";

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif"
};

const uploadDirectory = path.join(process.cwd(), "data", "uploads");

export type StagedNoteImage = {
  storageName: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export function getImageFiles(formData?: FormData) {
  if (!formData) return [];
  return formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

export function validateImageFiles(files: File[], retainedImageCount = 0) {
  if (retainedImageCount + files.length > MAX_NOTE_IMAGES) {
    return `A note can contain up to ${MAX_NOTE_IMAGES} images.`;
  }

  for (const file of files) {
    if (!ACCEPTED_NOTE_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_NOTE_IMAGE_TYPES)[number])) {
      return "Only JPEG, PNG, WebP, GIF, and AVIF images are supported.";
    }
    if (file.size > MAX_NOTE_IMAGE_SIZE) {
      return "Each image must be 4 MB or smaller.";
    }
  }

  return null;
}

export async function stageNoteImages(files: File[]): Promise<StagedNoteImage[]> {
  if (files.length === 0) return [];

  await mkdir(uploadDirectory, { recursive: true });
  const staged: StagedNoteImage[] = [];

  try {
    for (const file of files) {
      const storageName = `${randomUUID()}${extensionByMimeType[file.type]}`;
      await writeFile(
        path.join(uploadDirectory, storageName),
        Buffer.from(await file.arrayBuffer())
      );
      staged.push({
        storageName,
        originalName: file.name.slice(0, 255) || "image",
        mimeType: file.type,
        size: file.size
      });
    }
  } catch (error) {
    await deleteStoredImages(staged.map((image) => image.storageName));
    throw error;
  }

  return staged;
}

export async function readStoredImage(storageName: string) {
  return readFile(
    path.join(uploadDirectory, path.basename(storageName))
  );
}

export async function deleteStoredImages(storageNames: string[]) {
  await Promise.all(
    storageNames.map((storageName) =>
      rm(
        path.join(uploadDirectory, path.basename(storageName)),
        { force: true }
      ).catch(() => undefined)
    )
  );
}
