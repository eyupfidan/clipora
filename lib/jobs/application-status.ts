export const JOB_APPLICATION_STATUSES = ["saved", "applied", "interview", "offer", "rejected"] as const;
export type JobApplicationStatus = (typeof JOB_APPLICATION_STATUSES)[number];

export const JOB_STATUS_LABEL_KEYS = {
  saved: "jobStatusSaved",
  applied: "jobStatusApplied",
  interview: "jobStatusInterview",
  offer: "jobStatusOffer",
  rejected: "jobStatusRejected"
} as const satisfies Record<JobApplicationStatus, string>;

export function isJobApplicationStatus(value: unknown): value is JobApplicationStatus {
  return typeof value === "string" && (JOB_APPLICATION_STATUSES as readonly string[]).includes(value);
}
