import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/database/prisma";
import { isValidEntryDate, isValidMonth, getNextMonth } from "@/lib/journal/date";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { parseMobilePayload } from "@/lib/mobile/request";
import { journalDTO, mobileJournalSelect } from "@/lib/mobile/serializers";
import { deleteStoredAttachments, getAttachmentFiles, stageNoteAttachments, validateAttachmentFiles } from "@/lib/notes/attachments";
import { deleteStoredImages, getImageFiles, stageNoteImages, validateImageFiles } from "@/lib/notes/images";

type Payload = { entryDate?: unknown; title?: unknown; content?: unknown; color?: unknown };

export async function GET(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const month = new URL(request.url).searchParams.get("month");
  if (month && !isValidMonth(month)) return apiError("INVALID_MONTH");
  const entries = await prisma.journalEntry.findMany({
    where: { userId: user.id, ...(month ? { entryDate: { gte: `${month}-01`, lt: `${getNextMonth(month)}-01` } } : {}) },
    select: mobileJournalSelect, orderBy: { entryDate: "desc" }
  });
  return NextResponse.json({ entries: entries.map(journalDTO) });
}

export async function POST(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { payload, formData } = await parseMobilePayload<Payload>(request);
  if (!payload) return apiError("INVALID_PAYLOAD");
  const entryDate = typeof payload.entryDate === "string" ? payload.entryDate.trim() : "";
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const content = typeof payload.content === "string" ? payload.content.trim() : "";
  const images = getImageFiles(formData); const attachments = getAttachmentFiles(formData);
  if (!isValidEntryDate(entryDate)) return apiError("INVALID_DATE");
  if (!title && !content && !images.length && !attachments.length) return apiError("EMPTY_ENTRY");
  const fileError = validateImageFiles(images) || validateAttachmentFiles(attachments); if (fileError) return apiError(fileError);
  let stagedImages: Awaited<ReturnType<typeof stageNoteImages>> = [];
  let stagedAttachments: Awaited<ReturnType<typeof stageNoteAttachments>> = [];
  try {
    stagedImages = await stageNoteImages(images); stagedAttachments = await stageNoteAttachments(attachments);
    const entry = await prisma.journalEntry.create({
      data: { userId: user.id, entryDate, title, content, color: typeof payload.color === "string" ? payload.color : "#fffdf7", images: { create: stagedImages }, attachments: { create: stagedAttachments } },
      select: mobileJournalSelect
    });
    return NextResponse.json({ entry: journalDTO(entry) }, { status: 201 });
  } catch (error) {
    await deleteStoredImages(stagedImages.map((item) => item.storageName)); await deleteStoredAttachments(stagedAttachments.map((item) => item.storageName));
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return apiError("DUPLICATE_DATE", 409);
    throw error;
  }
}
