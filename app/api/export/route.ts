import { getCurrentUserId } from "@/lib/auth/current-user";
import { createBackupStream } from "@/lib/export/backup";
import { consumeRateLimit } from "@/lib/jobs/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const limit = consumeRateLimit(`export:${userId}`, 3, 60 * 60 * 1000);
  if (!limit.allowed) {
    return new Response("Too many backup requests. Please try again later.", {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) }
    });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(createBackupStream(userId), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="clipora-backup-${date}.zip"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
