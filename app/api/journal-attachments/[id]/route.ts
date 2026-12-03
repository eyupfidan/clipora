import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { openStoredAttachment } from "@/lib/notes/attachments";
import { storedFileResponse } from "@/lib/storage/stored-file";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;
  const attachment = await prisma.journalEntryAttachment.findFirst({
    where: { id, journalEntry: { userId } }
  });
  if (!attachment) return new NextResponse("Not found", { status: 404 });

  try {
    const file = await openStoredAttachment(attachment.storageName, request.headers.get("range"));
    const encodedName = encodeURIComponent(attachment.originalName);
    return storedFileResponse(file, {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodedName}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
