import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { prisma } from "@/lib/database/prisma";
import { openStoredImage, readStoredImageThumbnail } from "@/lib/notes/images";
import { storedFileResponse } from "@/lib/storage/stored-file";

type ImageRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: ImageRouteProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const image = await prisma.noteImage.findFirst({
    where: { id, note: { userId: session.user.id } },
    select: { storageName: true, mimeType: true }
  });

  if (!image) return new Response("Not found", { status: 404 });

  try {
    const wantsThumbnail = new URL(request.url).searchParams.get("variant") === "thumbnail";
    const thumbnail = wantsThumbnail
      ? await readStoredImageThumbnail(image.storageName)
      : null;
    const headers = {
      "Content-Type": thumbnail ? "image/webp" : image.mimeType,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff"
    };

    if (thumbnail) return new Response(new Uint8Array(thumbnail), { headers });
    return storedFileResponse(await openStoredImage(image.storageName, request.headers.get("range")), headers);
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
