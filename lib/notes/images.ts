import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  ACCEPTED_NOTE_IMAGE_TYPES,
  MAX_NOTE_IMAGES,
  MAX_NOTE_IMAGE_SIZE
} from "@/lib/notes/image-constants";
import { stripImageMetadata } from "@/lib/notes/image-metadata";
import {
  deleteObjects,
  getObject,
  putObject,
  usesObjectStorage
} from "@/lib/storage/object-storage";
import { openStoredFile } from "@/lib/storage/stored-file";

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif"
};

const uploadDirectory = path.join(process.cwd(), "data", "uploads");
const thumbnailDirectory = path.join(uploadDirectory, "thumbnails");
const thumbnailPromiseByStorageName = new Map<string, Promise<Buffer | null>>();

function getImageObjectKey(storageName: string) {
  return `images/${path.basename(storageName)}`;
}

function getThumbnailObjectKey(storageName: string) {
  return `images/thumbnails/${path.basename(storageName)}.webp`;
}

function getStoredImagePath(storageName: string) {
  return path.join(uploadDirectory, path.basename(storageName));
}

function getThumbnailPath(storageName: string) {
  return path.join(thumbnailDirectory, `${path.basename(storageName)}.webp`);
}

async function createStoredImageThumbnail(storageName: string, source?: Buffer) {
  try {
    const image = source ?? await readStoredImage(storageName);
    const thumbnail = await sharp(image, { animated: false })
      .rotate()
      .resize({
        width: 720,
        height: 720,
        fit: "inside",
        withoutEnlargement: true
      })
      .webp({ quality: 78, effort: 4 })
      .toBuffer();

    if (usesObjectStorage()) {
      await putObject(getThumbnailObjectKey(storageName), thumbnail, "image/webp");
    } else {
      await mkdir(thumbnailDirectory, { recursive: true });
      await writeFile(getThumbnailPath(storageName), thumbnail);
    }
    return thumbnail;
  } catch {
    return null;
  }
}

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

  if (!usesObjectStorage()) await mkdir(uploadDirectory, { recursive: true });
  const staged: StagedNoteImage[] = [];

  try {
    for (const file of files) {
      const storageName = `${randomUUID()}${extensionByMimeType[file.type]}`;
      const body = await stripImageMetadata(Buffer.from(await file.arrayBuffer()), file.type);
      if (usesObjectStorage()) {
        await putObject(getImageObjectKey(storageName), body, file.type);
      } else {
        await writeFile(getStoredImagePath(storageName), body);
      }
      staged.push({
        storageName,
        originalName: file.name.slice(0, 255) || "image",
        mimeType: file.type,
        size: body.length
      });
      await createStoredImageThumbnail(storageName, body);
    }
  } catch (error) {
    await deleteStoredImages(staged.map((image) => image.storageName));
    throw error;
  }

  return staged;
}

export function openStoredImage(storageName: string, range?: string | null) {
  return openStoredFile(
    { objectKey: getImageObjectKey(storageName), localPath: getStoredImagePath(storageName) },
    range
  );
}

export async function readStoredImage(storageName: string) {
  if (usesObjectStorage()) {
    try {
      return await getObject(getImageObjectKey(storageName));
    } catch {
      // Keep locally stored uploads readable after switching to S3.
    }
  }
  return readFile(getStoredImagePath(storageName));
}

export async function readStoredImageThumbnail(storageName: string) {
  try {
    if (usesObjectStorage()) {
      try {
        return await getObject(getThumbnailObjectKey(storageName));
      } catch {
        return await readFile(getThumbnailPath(storageName));
      }
    }
    return await readFile(getThumbnailPath(storageName));
  } catch {
    const safeStorageName = path.basename(storageName);
    const existingPromise = thumbnailPromiseByStorageName.get(safeStorageName);
    if (existingPromise) return existingPromise;

    const thumbnailPromise = createStoredImageThumbnail(safeStorageName).finally(() => {
      thumbnailPromiseByStorageName.delete(safeStorageName);
    });
    thumbnailPromiseByStorageName.set(safeStorageName, thumbnailPromise);
    return thumbnailPromise;
  }
}

export async function deleteStoredImages(storageNames: string[]) {
  if (usesObjectStorage()) {
    storageNames.forEach((storageName) => thumbnailPromiseByStorageName.delete(path.basename(storageName)));
    await deleteObjects(storageNames.flatMap((storageName) => [
      getImageObjectKey(storageName),
      getThumbnailObjectKey(storageName)
    ])).catch(() => undefined);
  }

  await Promise.all(
    storageNames.flatMap((storageName) => {
      const safeStorageName = path.basename(storageName);
      thumbnailPromiseByStorageName.delete(safeStorageName);
      return [
        rm(getStoredImagePath(safeStorageName), { force: true }).catch(() => undefined),
        rm(getThumbnailPath(safeStorageName), { force: true }).catch(() => undefined)
      ];
    })
  );
}
