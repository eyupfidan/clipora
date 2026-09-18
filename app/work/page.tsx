import { JobsBoard } from "@/components/jobs/JobsBoard";
import { requireUserId } from "@/lib/auth/current-user";
import { getJobListings } from "@/lib/jobs/queries";
import { jobLogoUrl } from "@/lib/jobs/source";
import { getJobSyncState } from "@/lib/jobs/sync";
import { getJobSettings } from "@/lib/jobs/settings";
import type { JobListItem, JobSector } from "@/types/jobs";

export const dynamic = "force-dynamic";

type WorkPageProps = {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    sector?: string;
  }>;
};

export default async function WorkPage({ searchParams }: WorkPageProps) {
  await requireUserId();

  const params = await searchParams;
  const page = Number.parseInt(params?.page ?? "1", 10) || 1;
  const sector: JobSector = params?.sector === "ozel" ? "ozel" : "devlet";

  const [result, state, settings] = await Promise.all([
    getJobListings({ page, query: params?.q, sector }),
    getJobSyncState(sector),
    getJobSettings()
  ]);

  const jobs: JobListItem[] = result.items.map((item) => {
    // For devlet listings: use Kariyer Kapısı logo helper (relative paths)
    // For ozel listings: logoPath is already a full https:// URL (Google favicon)
    const logoUrl =
      sector === "ozel" || item.logoPath.startsWith("http")
        ? item.logoPath
        : jobLogoUrl(item.logoPath);

    return {
      id: item.id,
      title: item.title,
      institution: item.institution,
      department: item.department,
      employmentType: item.employmentType,
      listingType: item.listingType,
      status: item.status,
      endDate: item.endDate ? item.endDate.toISOString() : null,
      applyUrl: item.applyUrl,
      logoUrl
    };
  });

  return (
    <JobsBoard
      jobs={jobs}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      lastSyncedAt={state?.lastSyncedAt ? state.lastSyncedAt.toISOString() : null}
      lastError={state?.lastStatus === "error" ? state.lastError : ""}
      searchQuery={params?.q}
      sector={sector}
      cronIntervalHours={settings.cronIntervalHours}
    />
  );
}
