import { JobsBoard } from "@/components/jobs/JobsBoard";
import { requireUserId } from "@/lib/auth/current-user";
import { prisma } from "@/lib/database/prisma";
import { getApplicationStatusByListing, getTrackedApplications } from "@/lib/jobs/applications";
import { getJobListings } from "@/lib/jobs/queries";
import { getJobSyncState } from "@/lib/jobs/sync";
import { getJobSettings } from "@/lib/jobs/settings";
import type { JobListItem } from "@/types/jobs";

export const dynamic = "force-dynamic";

type WorkPageProps = {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    tab?: string;
  }>;
};

export default async function WorkPage({ searchParams }: WorkPageProps) {
  const userId = await requireUserId();

  const params = await searchParams;
  const page = Number.parseInt(params?.page ?? "1", 10) || 1;
  const tab = params?.tab === "tracked" ? "tracked" : "all";

  const [result, state, settings, applications, trackedCount] = await Promise.all([
    getJobListings({ page, query: params?.q }),
    getJobSyncState(),
    getJobSettings(),
    tab === "tracked" ? getTrackedApplications(userId) : Promise.resolve([]),
    prisma.jobApplication.count({ where: { userId } })
  ]);
  const statusByListing = await getApplicationStatusByListing(userId, result.items.map((item) => item.id));

  const jobs: JobListItem[] = result.items.map((item) => ({
    id: item.id,
    title: item.title,
    institution: item.institution,
    department: item.department,
    employmentType: item.employmentType,
    listingType: item.listingType,
    status: item.status,
    endDate: item.endDate ? item.endDate.toISOString() : null,
    applyUrl: item.applyUrl,
    logoUrl: item.logoPath,
    applicationStatus: statusByListing.get(item.id) ?? null
  }));

  return (
    <JobsBoard
      jobs={jobs}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      lastSyncedAt={state?.lastSyncedAt ? state.lastSyncedAt.toISOString() : null}
      lastError={state?.lastStatus === "error" ? state.lastError : ""}
      searchQuery={params?.q}
      cronIntervalHours={settings.cronIntervalHours}
      tab={tab}
      applications={applications}
      trackedCount={trackedCount}
    />
  );
}
