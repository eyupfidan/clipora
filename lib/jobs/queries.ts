import type { JobListing, Prisma } from "@prisma/client";
import { prisma } from "@/lib/database/prisma";
import type { JobSector } from "@/lib/jobs/sync";

export const jobsPerPage = 9;

export type JobListingsPage = {
  items: JobListing[];
  total: number;
  page: number;
  totalPages: number;
};

export async function getJobListings({
  page = 1,
  query,
  sector = "devlet"
}: {
  page?: number;
  query?: string;
  sector?: JobSector;
}): Promise<JobListingsPage> {
  const now = new Date();
  const filters: Prisma.JobListingWhereInput[] = [
    { sector },
    { OR: [{ endDate: null }, { endDate: { gte: now } }] }
  ];

  const trimmedQuery = query?.trim();
  if (trimmedQuery) {
    filters.push({
      OR: [
        { title: { contains: trimmedQuery, mode: "insensitive" } },
        { institution: { contains: trimmedQuery, mode: "insensitive" } },
        { department: { contains: trimmedQuery, mode: "insensitive" } },
        { employmentType: { contains: trimmedQuery, mode: "insensitive" } }
      ]
    });
  }

  const where: Prisma.JobListingWhereInput = { AND: filters };
  const total = await prisma.jobListing.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / jobsPerPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const items = await prisma.jobListing.findMany({
    where,
    orderBy: [{ endDate: "asc" }, { institution: "asc" }],
    skip: (currentPage - 1) * jobsPerPage,
    take: jobsPerPage
  });

  return { items, total, page: currentPage, totalPages };
}
