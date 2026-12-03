import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { parseMobilePayload, stringArray } from "@/lib/mobile/request";
import { mobileNoteInclude, noteDTO } from "@/lib/mobile/serializers";
import { deleteStoredAttachments, getAttachmentFiles, stageNoteAttachments, validateAttachmentFiles } from "@/lib/notes/attachments";
import { deleteStoredImages, getImageFiles, stageNoteImages, validateImageFiles } from "@/lib/notes/images";

type NotePayload = {
  title?: unknown; content?: unknown; color?: unknown; isPinned?: unknown; isArchived?: unknown;
  isDeleted?: unknown; showOnHomepage?: unknown; labelIds?: unknown; imageIds?: unknown; attachmentIds?: unknown;
  expectedVersion?: unknown;
};
type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const note = await prisma.note.findFirst({ where: { id, userId: user.id }, include: mobileNoteInclude });
  return note ? NextResponse.json({ note: noteDTO(note) }) : apiError("NOT_FOUND", 404);
}

export async function PATCH(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const current = await prisma.note.findFirst({ where: { id, userId: user.id }, include: mobileNoteInclude });
  if (!current) return apiError("NOT_FOUND", 404);
  const { payload, formData } = await parseMobilePayload<NotePayload>(request);
  if (!payload) return apiError("INVALID_PAYLOAD");
  const expectedVersion = typeof payload.expectedVersion === "number" && Number.isInteger(payload.expectedVersion) ? payload.expectedVersion : undefined;
  if (expectedVersion !== undefined && current.version !== expectedVersion) return apiError("CONFLICT", 409);

  const title = typeof payload.title === "string" ? payload.title.trim() : current.title;
  const content = typeof payload.content === "string" ? payload.content.trim() : current.content;
  const labelIds = payload.labelIds === undefined ? current.labels.map((item) => item.labelId) : stringArray(payload.labelIds);
  const imageIds = payload.imageIds === undefined ? current.images.map((item) => item.id) : stringArray(payload.imageIds);
  const attachmentIds = payload.attachmentIds === undefined ? current.attachments.map((item) => item.id) : stringArray(payload.attachmentIds);
  const keptImages = current.images.filter((item) => imageIds.includes(item.id));
  const keptAttachments = current.attachments.filter((item) => attachmentIds.includes(item.id));
  const removedImages = current.images.filter((item) => !imageIds.includes(item.id));
  const removedAttachments = current.attachments.filter((item) => !attachmentIds.includes(item.id));
  const newImages = getImageFiles(formData); const newAttachments = getAttachmentFiles(formData);
  const fileError = validateImageFiles(newImages, keptImages.length) || validateAttachmentFiles(newAttachments, keptAttachments.length);
  if (fileError) return apiError(fileError);
  if (!title && !content && keptImages.length + newImages.length === 0 && keptAttachments.length + newAttachments.length === 0) return apiError("EMPTY_NOTE");
  if (labelIds.length !== await prisma.label.count({ where: { userId: user.id, id: { in: labelIds } } })) return apiError("INVALID_LABEL");

  let stagedImages: Awaited<ReturnType<typeof stageNoteImages>> = [];
  let stagedAttachments: Awaited<ReturnType<typeof stageNoteAttachments>> = [];
  try {
    stagedImages = await stageNoteImages(newImages); stagedAttachments = await stageNoteAttachments(newAttachments);
    let nextPinned = typeof payload.isPinned === "boolean" ? payload.isPinned : current.isPinned;
    let nextArchived = typeof payload.isArchived === "boolean" ? payload.isArchived : current.isArchived;
    const nextDeleted = typeof payload.isDeleted === "boolean" ? payload.isDeleted : current.isDeleted;
    if (payload.isPinned === true) nextArchived = false;
    if (payload.isArchived === true) nextPinned = false;
    if (nextDeleted) { nextPinned = false; nextArchived = false; }
    const note = await prisma.note.update({
      where: { id, ...(expectedVersion !== undefined ? { version: expectedVersion } : {}) }, data: {
        version: { increment: 1 },
        title, content,
        color: typeof payload.color === "string" ? payload.color : current.color,
        isPinned: nextPinned,
        isArchived: nextArchived,
        isDeleted: nextDeleted,
        showOnHomepage: labelIds.length === 0 ? true : typeof payload.showOnHomepage === "boolean" ? payload.showOnHomepage : current.showOnHomepage,
        labels: { deleteMany: {}, create: labelIds.map((labelId) => ({ label: { connect: { id: labelId } } })) },
        images: { deleteMany: removedImages.map(({ id: imageId }) => ({ id: imageId })), create: stagedImages },
        attachments: { deleteMany: removedAttachments.map(({ id: attachmentId }) => ({ id: attachmentId })), create: stagedAttachments }
      }, include: mobileNoteInclude
    });
    await deleteStoredImages(removedImages.map((item) => item.storageName));
    await deleteStoredAttachments(removedAttachments.map((item) => item.storageName));
    return NextResponse.json({ note: noteDTO(note) });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((item) => item.storageName));
    await deleteStoredAttachments(stagedAttachments.map((item) => item.storageName));
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return apiError("CONFLICT", 409);
    throw error;
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const current = await prisma.note.findFirst({ where: { id, userId: user.id }, include: { images: true, attachments: true } });
  if (!current) return apiError("NOT_FOUND", 404);
  if (new URL(request.url).searchParams.get("permanent") !== "1") {
    await prisma.note.update({ where: { id }, data: { isDeleted: true, isArchived: false } });
  } else {
    await prisma.note.delete({ where: { id } });
    await deleteStoredImages(current.images.map((item) => item.storageName));
    await deleteStoredAttachments(current.attachments.map((item) => item.storageName));
  }
  return new Response(null, { status: 204 });
}
