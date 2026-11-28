import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/current-user";
import { consumeRateLimit } from "@/lib/jobs/rate-limit";
import { syncJobListings } from "@/lib/jobs/sync";
import { getJobSettings } from "@/lib/jobs/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";

  const settings = await getJobSettings();
  const limit = force ? settings.rateLimitForceMaxReq : settings.rateLimitAutoMaxReq;
  const windowMs =
    (force ? settings.rateLimitForceWindowSec : settings.rateLimitAutoWindowSec) * 1000;

  const rateLimit = consumeRateLimit(
    `jobs-sync:${force ? "force" : "auto"}:${userId}`,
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

  const result = await syncJobListings({ force });

  return NextResponse.json(result);
}
