import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { prisma } from "@/lib/database/prisma";
import { readStoredImage } from "@/lib/notes/images";

type ImageRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ImageRouteProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const image = await prisma.noteImage.findFirst({
    where: { id, note: { userId: session.user.id } },
    select: { storageName: true, mimeType: true }
  });

  if (!image) return new Response("Not found", { status: 404 });

  try {
    const file = await readStoredImage(image.storageName);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": image.mimeType,
        "Cache-Control": "private, max-age=3600"
      }
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
