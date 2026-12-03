import type { JobApplicationStatus } from "@/lib/jobs/application-status";

export type JobListItem = {
  id: string;
  title: string;
  institution: string;
  department: string;
  employmentType: string;
  listingType: number;
  status: string;
  endDate: string | null;
  applyUrl: string;
  logoUrl: string;
  applicationStatus?: JobApplicationStatus | null;
};

export type JobApplicationItem = {
  id: string;
  status: JobApplicationStatus;
  note: string;
  title: string;
  institution: string;
  applyUrl: string;
  logoUrl: string;
  endDate: string | null;
  isListingActive: boolean;
  updatedAt: string;
};
