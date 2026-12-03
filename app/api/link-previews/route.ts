import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/current-user";
import { getSafeLinkPreviews } from "@/lib/notes/link-preview";

export async function GET(request: Request) {
  const userId = await getCurrentUserId();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const urls = searchParams.getAll("url");

  if (urls.length === 0) {
    return NextResponse.json([]);
  }

  const previews = await getSafeLinkPreviews(urls);

  return NextResponse.json(previews, {
    headers: {
      "Cache-Control": "private, max-age=86400"
    }
  });
}
