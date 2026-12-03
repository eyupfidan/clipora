import "server-only";

import { prisma } from "@/lib/database/prisma";
import { isJobApplicationStatus, JOB_APPLICATION_STATUSES, type JobApplicationStatus } from "@/lib/jobs/application-status";
import type { JobApplicationItem } from "@/types/jobs";

export async function getApplicationStatusByListing(userId: string, listingIds: string[]) {
  if (listingIds.length === 0) return new Map<string, JobApplicationStatus>();
  const applications = await prisma.jobApplication.findMany({
    where: { userId, jobListingId: { in: listingIds } },
    select: { jobListingId: true, status: true }
  });
  return new Map(
    applications
      .filter((application) => application.jobListingId && isJobApplicationStatus(application.status))
      .map((application) => [application.jobListingId as string, application.status as JobApplicationStatus])
  );
}

export async function getTrackedApplications(userId: string): Promise<JobApplicationItem[]> {
  const now = new Date();
  const applications = await prisma.jobApplication.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { jobListing: { select: { endDate: true, logoPath: true } } }
  });

  return applications.map((application) => ({
    id: application.id,
    status: isJobApplicationStatus(application.status) ? application.status : JOB_APPLICATION_STATUSES[0],
    note: application.note,
    title: application.title,
    institution: application.institution,
    applyUrl: application.applyUrl,
    logoUrl: application.jobListing?.logoPath ?? "",
    endDate: application.jobListing?.endDate?.toISOString() ?? null,
    isListingActive: Boolean(application.jobListing && (!application.jobListing.endDate || application.jobListing.endDate >= now)),
    updatedAt: application.updatedAt.toISOString()
  }));
}
