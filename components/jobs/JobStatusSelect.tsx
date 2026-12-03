"use client";

import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { JOB_APPLICATION_STATUSES, JOB_STATUS_LABEL_KEYS, type JobApplicationStatus } from "@/lib/jobs/application-status";

const statusStyles: Record<JobApplicationStatus, string> = {
  saved: "border-[#c6dafc] bg-[#e8f0fe] text-[#1967d2]",
  applied: "border-[#fde293] bg-[#fef7e0] text-[#b06000]",
  interview: "border-[#d7aefb] bg-[#f3e8fd] text-[#8430ce]",
  offer: "border-[#a8dab5] bg-[#e6f4ea] text-[#137333]",
  rejected: "border-[#f6aea9] bg-[#fce8e6] text-[#c5221f]"
};

type JobStatusSelectProps = {
  value: JobApplicationStatus | null;
  onChange: (status: JobApplicationStatus | null) => void;
  allowNone?: boolean;
  disabled?: boolean;
  className?: string;
};

export function JobStatusSelect({ value, onChange, allowNone = true, disabled, className }: JobStatusSelectProps) {
  const { t } = useLanguage();

  return (
    <select
      aria-label={t("jobApplicationStatus")}
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value ? (event.target.value as JobApplicationStatus) : null)}
      className={clsx(
        "h-9 rounded-full border px-3 text-sm font-medium outline-none transition focus:ring-2 focus:ring-[#1a73e8]/40 disabled:opacity-60",
        value ? statusStyles[value] : "border-[#dadce0] bg-white text-[#3c4043]",
        className
      )}
    >
      {allowNone ? <option value="">{t("jobNotTracked")}</option> : null}
      {JOB_APPLICATION_STATUSES.map((status) => (
        <option key={status} value={status}>
          {t(JOB_STATUS_LABEL_KEYS[status])}
        </option>
      ))}
    </select>
  );
}
