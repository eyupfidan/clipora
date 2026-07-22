import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { readStoredAttachment } from "@/lib/notes/attachments";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  const { id } = await params;
  const attachment = await prisma.journalEntryAttachment.findFirst({
    where: { id, journalEntry: { userId } }
  });
  if (!attachment) return new NextResponse("Not found", { status: 404 });

  try {
    const file = await readStoredAttachment(attachment.storageName);
    const encodedName = encodeURIComponent(attachment.originalName);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Length": String(attachment.size),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
