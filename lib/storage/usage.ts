import "server-only";

import { prisma } from "@/lib/database/prisma";

export type StorageUsage = {
  imageBytes: number;
  imageCount: number;
  attachmentBytes: number;
  attachmentCount: number;
  totalBytes: number;
};

export async function getStorageUsage(userId: string): Promise<StorageUsage> {
  const [noteImages, journalImages, noteAttachments, journalAttachments] = await Promise.all([
    prisma.noteImage.aggregate({ where: { note: { userId } }, _sum: { size: true }, _count: true }),
    prisma.journalEntryImage.aggregate({ where: { journalEntry: { userId } }, _sum: { size: true }, _count: true }),
    prisma.noteAttachment.aggregate({ where: { note: { userId } }, _sum: { size: true }, _count: true }),
    prisma.journalEntryAttachment.aggregate({ where: { journalEntry: { userId } }, _sum: { size: true }, _count: true })
  ]);

  const imageBytes = (noteImages._sum.size ?? 0) + (journalImages._sum.size ?? 0);
  const attachmentBytes = (noteAttachments._sum.size ?? 0) + (journalAttachments._sum.size ?? 0);

  return {
    imageBytes,
    imageCount: noteImages._count + journalImages._count,
    attachmentBytes,
    attachmentCount: noteAttachments._count + journalAttachments._count,
    totalBytes: imageBytes + attachmentBytes
  };
}
