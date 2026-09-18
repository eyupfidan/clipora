import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { parseMobilePayload, stringArray } from "@/lib/mobile/request";
import { mobileNoteInclude, noteDTO } from "@/lib/mobile/serializers";
import { getAttachmentFiles, stageNoteAttachments, validateAttachmentFiles, deleteStoredAttachments } from "@/lib/notes/attachments";
import { DEFAULT_NOTE_COLOR } from "@/lib/notes/colors";
import { getImageFiles, stageNoteImages, validateImageFiles, deleteStoredImages } from "@/lib/notes/images";
import { getSearchVariations } from "@/lib/utils/search";

type NotePayload = {
  title?: unknown; content?: unknown; color?: unknown; isPinned?: unknown;
  isArchived?: unknown; showOnHomepage?: unknown; labelIds?: unknown;
};

export async function GET(request: Request) {
  const user = await requireMobileUser(request);
  if (!user) return unauthorized();
  const params = new URL(request.url).searchParams;
  const scope = params.get("scope") ?? "active";
  const query = params.get("q")?.trim();
  const labelId = params.get("labelId");
  const where: Prisma.NoteWhereInput = { userId: user.id };

  if (scope === "all") { /* User-scoped full synchronization. */ }
  else if (scope === "active") Object.assign(where, { isDeleted: false, isArchived: false, showOnHomepage: true });
  else if (scope === "archive") Object.assign(where, { isDeleted: false, isArchived: true });
  else if (scope === "trash") where.isDeleted = true;
  else if (scope === "label" && labelId) Object.assign(where, { isDeleted: false, labels: { some: { labelId } } });
  else return apiError("INVALID_SCOPE");

  if (query) {
    const variations = getSearchVariations(query);
    where.OR = [
      ...variations.map((v) => ({ title: { contains: v, mode: "insensitive" as const } })),
      ...variations.map((v) => ({ content: { contains: v, mode: "insensitive" as const } }))
    ];
  }

  const notes = await prisma.note.findMany({
    where, include: mobileNoteInclude,
    orderBy: [{ isPinned: "desc" }, { position: "asc" }, { updatedAt: "desc" }]
  });
  return NextResponse.json({ notes: notes.map(noteDTO) });
}

export async function POST(request: Request) {
  const user = await requireMobileUser(request);
  if (!user) return unauthorized();
  const { payload, formData } = await parseMobilePayload<NotePayload>(request);
  if (!payload) return apiError("INVALID_PAYLOAD");

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const content = typeof payload.content === "string" ? payload.content.trim() : "";
  const labelIds = stringArray(payload.labelIds);
  const images = getImageFiles(formData);
  const attachments = getAttachmentFiles(formData);
  const fileError = validateImageFiles(images) || validateAttachmentFiles(attachments);
  if (fileError) return apiError(fileError);
  if (!title && !content && images.length === 0 && attachments.length === 0) return apiError("EMPTY_NOTE");
  if (labelIds.length !== await prisma.label.count({ where: { userId: user.id, id: { in: labelIds } } })) return apiError("INVALID_LABEL");

  let stagedImages: Awaited<ReturnType<typeof stageNoteImages>> = [];
  let stagedAttachments: Awaited<ReturnType<typeof stageNoteAttachments>> = [];
  try {
    stagedImages = await stageNoteImages(images);
    stagedAttachments = await stageNoteAttachments(attachments);
    const note = await prisma.note.create({
      data: {
        userId: user.id, title, content,
        color: typeof payload.color === "string" ? payload.color : DEFAULT_NOTE_COLOR,
        isPinned: payload.isPinned === true && payload.isArchived !== true,
        isArchived: payload.isArchived === true,
        showOnHomepage: labelIds.length === 0 ? true : payload.showOnHomepage !== false,
        labels: { create: labelIds.map((labelId) => ({ label: { connect: { id: labelId } } })) },
        images: { create: stagedImages }, attachments: { create: stagedAttachments }
      },
      include: mobileNoteInclude
    });
    return NextResponse.json({ note: noteDTO(note) }, { status: 201 });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((item) => item.storageName));
    await deleteStoredAttachments(stagedAttachments.map((item) => item.storageName));
    throw error;
  }
}

export async function PUT(request: Request) {
  const user = await requireMobileUser(request);
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null) as { noteIds?: unknown } | null;
  const noteIds = stringArray(body?.noteIds);
  if (noteIds.length !== await prisma.note.count({ where: { userId: user.id, id: { in: noteIds } } })) return apiError("INVALID_NOTE_ORDER");
  await prisma.$transaction(noteIds.map((id, position) => prisma.note.updateMany({ where: { id, userId: user.id }, data: { position } })));
  return NextResponse.json({ ok: true });
}
