import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ACCEPTED_NOTE_IMAGE_TYPES } from "@/lib/notes/image-constants";
import {
  deleteObjects,
  getObject,
  putObject,
  usesObjectStorage
} from "@/lib/storage/object-storage";

export const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const AVATAR_FILE_PATTERN = /^[0-9a-f-]+\.webp$/i;
const AVATAR_URL_PREFIX = "/api/avatars/";
const avatarDirectory = path.join(process.cwd(), "data", "avatars");

function getAvatarObjectKey(fileName: string) {
  return `avatars/${path.basename(fileName)}`;
}

function getLocalAvatarPath(fileName: string) {
  return path.join(avatarDirectory, path.basename(fileName));
}

export function isValidAvatarFilename(fileName: string) {
  return AVATAR_FILE_PATTERN.test(fileName);
}

export function extractManagedAvatarName(imageUrl?: string | null) {
  if (!imageUrl || !imageUrl.startsWith(AVATAR_URL_PREFIX)) return null;
  const candidate = path.basename(imageUrl.slice(AVATAR_URL_PREFIX.length));
  return isValidAvatarFilename(candidate) ? candidate : null;
}

export function validateAvatarFile(file: File): string | null {
  if (!ACCEPTED_NOTE_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_NOTE_IMAGE_TYPES)[number])) {
    return "INVALID_IMAGE_TYPE";
  }
  if (file.size > MAX_AVATAR_SIZE) {
    return "IMAGE_TOO_LARGE";
  }
  return null;
}

export async function storeAvatarFile(file: File): Promise<string> {
  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const processed = await sharp(inputBuffer, { animated: false })
    .rotate()
    .resize({
      width: 256,
      height: 256,
      fit: "cover",
      position: "attention"
    })
    .webp({ quality: 82 })
    .toBuffer();

  const fileName = `${randomUUID()}.webp`;

  if (usesObjectStorage()) {
    await putObject(getAvatarObjectKey(fileName), processed, "image/webp");
  } else {
    await mkdir(avatarDirectory, { recursive: true });
    await writeFile(getLocalAvatarPath(fileName), processed);
  }

  return `${AVATAR_URL_PREFIX}${fileName}`;
}

export async function readStoredAvatar(fileName: string): Promise<Buffer> {
  if (!isValidAvatarFilename(fileName)) {
    throw new Error("Invalid avatar filename");
  }

  if (usesObjectStorage()) {
    try {
      return await getObject(getAvatarObjectKey(fileName));
    } catch {
      // Keep locally stored avatars readable after switching to S3.
    }
  }

  return readFile(getLocalAvatarPath(fileName));
}

export async function deleteManagedAvatarIfOwned(imageUrl?: string | null) {
  const fileName = extractManagedAvatarName(imageUrl);
  if (!fileName) return;

  if (usesObjectStorage()) {
    await deleteObjects([getAvatarObjectKey(fileName)]).catch(() => undefined);
  }

  await rm(getLocalAvatarPath(fileName), { force: true }).catch(() => undefined);
}
