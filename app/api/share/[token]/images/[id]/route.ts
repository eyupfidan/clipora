import { openStoredImage, readStoredImageThumbnail } from "@/lib/notes/images";
import { getSharedNoteImage } from "@/lib/notes/share";
import { storedFileResponse } from "@/lib/storage/stored-file";

type Context = { params: Promise<{ token: string; id: string }> };

export async function GET(request: Request, { params }: Context) {
  const { token, id } = await params;
  const image = await getSharedNoteImage(token, id);
  if (!image) return new Response("Not found", { status: 404 });

  try {
    const wantsThumbnail = new URL(request.url).searchParams.get("variant") === "thumbnail";
    const thumbnail = wantsThumbnail ? await readStoredImageThumbnail(image.storageName) : null;
    const headers = {
      "Content-Type": thumbnail ? "image/webp" : image.mimeType,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex"
    };
    if (thumbnail) return new Response(new Uint8Array(thumbnail), { headers });
    return storedFileResponse(await openStoredImage(image.storageName, request.headers.get("range")), headers);
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
