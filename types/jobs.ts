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
};

export type JobSector = "devlet" | "ozel";
