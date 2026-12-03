import "server-only";

import { prisma } from "@/lib/database/prisma";
import { deleteStoredAttachments } from "@/lib/notes/attachments";
import { deleteStoredImages } from "@/lib/notes/images";

export const TRASH_RETENTION_DAYS = 30;
const BATCH_SIZE = 100;

export async function purgeExpiredTrash(now = new Date()) {
  const cutoff = new Date(now.getTime() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  let deleted = 0;

  for (;;) {
    const notes = await prisma.note.findMany({
      where: { isDeleted: true, deletedAt: { lt: cutoff } },
      select: {
        id: true,
        images: { select: { storageName: true } },
        attachments: { select: { storageName: true } }
      },
      take: BATCH_SIZE
    });
    if (notes.length === 0) break;

    const { count } = await prisma.note.deleteMany({
      where: { id: { in: notes.map((note) => note.id) }, isDeleted: true, deletedAt: { lt: cutoff } }
    });
    deleted += count;

    await deleteStoredImages(notes.flatMap((note) => note.images.map((image) => image.storageName)));
    await deleteStoredAttachments(notes.flatMap((note) => note.attachments.map((attachment) => attachment.storageName)));

    if (notes.length < BATCH_SIZE) break;
  }

  return { notesDeleted: deleted };
}
