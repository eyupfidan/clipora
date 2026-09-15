import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { isValidEntryDate } from "@/lib/journal/date";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { parseMobilePayload, stringArray } from "@/lib/mobile/request";
import { journalDTO, mobileJournalSelect } from "@/lib/mobile/serializers";
import { deleteStoredAttachments, getAttachmentFiles, stageNoteAttachments, validateAttachmentFiles } from "@/lib/notes/attachments";
import { deleteStoredImages, getImageFiles, stageNoteImages, validateImageFiles } from "@/lib/notes/images";

type Payload = { entryDate?: unknown; title?: unknown; content?: unknown; color?: unknown; imageIds?: unknown; attachmentIds?: unknown };
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const current = await prisma.journalEntry.findFirst({ where: { id, userId: user.id }, include: { images: true, attachments: true } });
  if (!current) return apiError("NOT_FOUND", 404);
  const { payload, formData } = await parseMobilePayload<Payload>(request); if (!payload) return apiError("INVALID_PAYLOAD");
  const entryDate = typeof payload.entryDate === "string" ? payload.entryDate.trim() : current.entryDate;
  const title = typeof payload.title === "string" ? payload.title.trim() : current.title;
  const content = typeof payload.content === "string" ? payload.content.trim() : current.content;
  const imageIds = payload.imageIds === undefined ? current.images.map((item) => item.id) : stringArray(payload.imageIds);
  const attachmentIds = payload.attachmentIds === undefined ? current.attachments.map((item) => item.id) : stringArray(payload.attachmentIds);
  const keptImages = current.images.filter((item) => imageIds.includes(item.id)); const removedImages = current.images.filter((item) => !imageIds.includes(item.id));
  const keptAttachments = current.attachments.filter((item) => attachmentIds.includes(item.id)); const removedAttachments = current.attachments.filter((item) => !attachmentIds.includes(item.id));
  const newImages = getImageFiles(formData); const newAttachments = getAttachmentFiles(formData);
  if (!isValidEntryDate(entryDate)) return apiError("INVALID_DATE");
  if (!title && !content && keptImages.length + newImages.length === 0 && keptAttachments.length + newAttachments.length === 0) return apiError("EMPTY_ENTRY");
  const fileError = validateImageFiles(newImages, keptImages.length) || validateAttachmentFiles(newAttachments, keptAttachments.length); if (fileError) return apiError(fileError);
  let stagedImages: Awaited<ReturnType<typeof stageNoteImages>> = []; let stagedAttachments: Awaited<ReturnType<typeof stageNoteAttachments>> = [];
  try {
    stagedImages = await stageNoteImages(newImages); stagedAttachments = await stageNoteAttachments(newAttachments);
    const entry = await prisma.journalEntry.update({
      where: { id }, data: {
        entryDate, title, content, color: typeof payload.color === "string" ? payload.color : current.color,
        images: { deleteMany: removedImages.map(({ id: imageId }) => ({ id: imageId })), create: stagedImages },
        attachments: { deleteMany: removedAttachments.map(({ id: attachmentId }) => ({ id: attachmentId })), create: stagedAttachments }
      }, select: mobileJournalSelect
    });
    await deleteStoredImages(removedImages.map((item) => item.storageName)); await deleteStoredAttachments(removedAttachments.map((item) => item.storageName));
    return NextResponse.json({ entry: journalDTO(entry) });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((item) => item.storageName)); await deleteStoredAttachments(stagedAttachments.map((item) => item.storageName));
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return apiError("DUPLICATE_DATE", 409);
    throw error;
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const entry = await prisma.journalEntry.findFirst({ where: { id, userId: user.id }, include: { images: true, attachments: true } });
  if (!entry) return apiError("NOT_FOUND", 404);
  await prisma.journalEntry.delete({ where: { id } });
  await deleteStoredImages(entry.images.map((item) => item.storageName)); await deleteStoredAttachments(entry.attachments.map((item) => item.storageName));
  return new Response(null, { status: 204 });
}
