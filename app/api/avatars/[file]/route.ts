import { getCurrentUserId } from "@/lib/auth/current-user";
import { isValidAvatarFilename, readStoredAvatar } from "@/lib/auth/avatar";
import { requireMobileUser } from "@/lib/mobile/auth";

type AvatarRouteProps = {
  params: Promise<{ file: string }>;
};

export async function GET(request: Request, { params }: AvatarRouteProps) {
  const webUserId = await getCurrentUserId();
  const mobileUser = webUserId ? null : await requireMobileUser(request);
  if (!webUserId && !mobileUser) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { file } = await params;
  if (!isValidAvatarFilename(file)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const buffer = await readStoredAvatar(file);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
