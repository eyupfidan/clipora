import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";
import { prisma } from "@/lib/database/prisma";
import { readStoredAttachment } from "@/lib/notes/attachments";
import { readStoredImage, readStoredImageThumbnail } from "@/lib/notes/images";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const { id } = await params;
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");

  if (kind === "note-image" || kind === "journal-image") {
    const image = kind === "note-image"
      ? await prisma.noteImage.findFirst({ where: { id, note: { userId: user.id } }, select: { storageName: true, mimeType: true } })
      : await prisma.journalEntryImage.findFirst({ where: { id, journalEntry: { userId: user.id } }, select: { storageName: true, mimeType: true } });
    if (!image) return apiError("NOT_FOUND", 404);
    try {
      const thumbnail = url.searchParams.get("variant") === "thumbnail" ? await readStoredImageThumbnail(image.storageName) : null;
      const data = thumbnail ?? await readStoredImage(image.storageName);
      return new Response(new Uint8Array(data), { headers: { "Content-Type": thumbnail ? "image/webp" : image.mimeType, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
    } catch { return apiError("NOT_FOUND", 404); }
  }

  if (kind === "note-attachment" || kind === "journal-attachment") {
    const file = kind === "note-attachment"
      ? await prisma.noteAttachment.findFirst({ where: { id, note: { userId: user.id } }, select: { storageName: true, originalName: true, mimeType: true, size: true } })
      : await prisma.journalEntryAttachment.findFirst({ where: { id, journalEntry: { userId: user.id } }, select: { storageName: true, originalName: true, mimeType: true, size: true } });
    if (!file) return apiError("NOT_FOUND", 404);
    try {
      const data = await readStoredAttachment(file.storageName);
      return new Response(new Uint8Array(data), { headers: {
        "Content-Type": file.mimeType, "Content-Length": String(file.size),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
        "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"
      } });
    } catch { return apiError("NOT_FOUND", 404); }
  }

  return apiError("INVALID_MEDIA_KIND");
}
