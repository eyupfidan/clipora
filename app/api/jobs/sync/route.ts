import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/current-user";
import { syncJobListings } from "@/lib/jobs/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const force = new URL(request.url).searchParams.get("force") === "1";
  const result = await syncJobListings({ force });

  return NextResponse.json(result);
}
