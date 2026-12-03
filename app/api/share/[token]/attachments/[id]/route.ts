import { openStoredAttachment } from "@/lib/notes/attachments";
import { getSharedNoteAttachment } from "@/lib/notes/share";
import { storedFileResponse } from "@/lib/storage/stored-file";

type Context = { params: Promise<{ token: string; id: string }> };

export async function GET(request: Request, { params }: Context) {
  const { token, id } = await params;
  const attachment = await getSharedNoteAttachment(token, id);
  if (!attachment) return new Response("Not found", { status: 404 });

  try {
    const file = await openStoredAttachment(attachment.storageName, request.headers.get("range"));
    return storedFileResponse(file, {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex"
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
