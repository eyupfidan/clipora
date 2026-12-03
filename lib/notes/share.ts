import "server-only";

import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/database/prisma";

export const SHARE_EXPIRY_OPTIONS = [0, 1, 7, 30] as const;
export type ShareExpiryDays = (typeof SHARE_EXPIRY_OPTIONS)[number];

const shareTokenPattern = /^[A-Za-z0-9_-]{32}$/;

export function createShareToken() {
  return randomBytes(24).toString("base64url");
}

export function isShareTokenFormat(token: string) {
  return shareTokenPattern.test(token);
}

function activeShareWhere(token: string) {
  return {
    shareToken: token,
    isDeleted: false,
    OR: [{ shareExpiresAt: null }, { shareExpiresAt: { gt: new Date() } }]
  };
}

export async function getSharedNote(token: string) {
  if (!isShareTokenFormat(token)) return null;

  return prisma.note.findFirst({
    where: activeShareWhere(token),
    select: {
      title: true,
      content: true,
      color: true,
      updatedAt: true,
      shareExpiresAt: true,
      images: {
        select: { id: true, originalName: true },
        orderBy: { createdAt: "asc" }
      },
      attachments: {
        select: { id: true, originalName: true, size: true },
        orderBy: { createdAt: "asc" }
      }
    }
  });
}

export async function getSharedNoteImage(token: string, imageId: string) {
  if (!isShareTokenFormat(token)) return null;
  return prisma.noteImage.findFirst({
    where: { id: imageId, note: activeShareWhere(token) },
    select: { storageName: true, mimeType: true }
  });
}

export async function getSharedNoteAttachment(token: string, attachmentId: string) {
  if (!isShareTokenFormat(token)) return null;
  return prisma.noteAttachment.findFirst({
    where: { id: attachmentId, note: activeShareWhere(token) },
    select: { storageName: true, mimeType: true, originalName: true }
  });
}
