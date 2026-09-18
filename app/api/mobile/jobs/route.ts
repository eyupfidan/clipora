import { NextResponse } from "next/server";
import { getJobListings } from "@/lib/jobs/queries";
import { jobLogoUrl } from "@/lib/jobs/source";
import { getJobSyncState } from "@/lib/jobs/sync";
import { apiError, requireMobileUser, unauthorized } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const user = await requireMobileUser(request); if (!user) return unauthorized();
  const params = new URL(request.url).searchParams;
  const parsedPage = Number.parseInt(params.get("page") ?? "1", 10);
  if (!Number.isFinite(parsedPage) || parsedPage < 1) return apiError("INVALID_PAGE");
  const [result, state] = await Promise.all([getJobListings({ page: parsedPage, query: params.get("q") ?? undefined, sector: "devlet" }), getJobSyncState("devlet")]);
  return NextResponse.json({
    jobs: result.items.map((item) => ({
      id: item.id, title: item.title, institution: item.institution, department: item.department,
      employmentType: item.employmentType, listingType: item.listingType, status: item.status,
      endDate: item.endDate?.toISOString() ?? null, applyUrl: item.applyUrl, logoUrl: jobLogoUrl(item.logoPath)
    })),
    page: result.page, totalPages: result.totalPages, total: result.total,
    lastSyncedAt: state?.lastSyncedAt?.toISOString() ?? null
  });
}
