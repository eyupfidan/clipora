import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/current-user";
import { consumeRateLimit } from "@/lib/jobs/rate-limit";
import { syncJobListings, type JobSector } from "@/lib/jobs/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const forcedLimit = { limit: 3, windowMs: 60 * 1000 };
const defaultLimit = { limit: 20, windowMs: 60 * 1000 };

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const rawSector = url.searchParams.get("sector");
  const sector: JobSector = rawSector === "ozel" ? "ozel" : "devlet";

  const { limit, windowMs } = force ? forcedLimit : defaultLimit;
  const rateLimit = consumeRateLimit(
    `jobs-sync:${sector}:${force ? "force" : "auto"}:${userId}`,
    limit,
    windowMs
  );

  if (!rateLimit.allowed) {
    const retryAfter = Math.ceil(rateLimit.retryAfterMs / 1000);
    return NextResponse.json(
      { ok: false, error: "rate_limited", retryAfter },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const result = await syncJobListings(sector, { force });

  return NextResponse.json(result);
}
