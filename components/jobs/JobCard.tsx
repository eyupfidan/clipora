"use client";

import { Building2, CalendarClock, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setJobListingStatus } from "@/app/actions/job-application-actions";
import { JobStatusSelect } from "@/components/jobs/JobStatusSelect";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { JobListItem } from "@/types/jobs";

export function JobCard({ job, index = 0 }: { job: JobListItem; index?: number }) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [status, setStatus] = useState(job.applicationStatus ?? null);
  const [isPending, startTransition] = useTransition();
  const deadline = job.endDate
    ? new Date(job.endDate).toLocaleDateString(language, {
        day: "2-digit",
        month: "long",
        year: "numeric"
      })
    : null;

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 35, 300)}ms` }}
      className="flex h-full flex-col rounded-xl border border-[#e0e0e0] bg-white p-4 shadow-sm transition-[opacity,transform,box-shadow,border-color] duration-200 animate-page-in hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        {job.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.logoUrl}
            alt=""
            loading="lazy"
            className="h-10 w-10 shrink-0 rounded object-contain"
          />
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
            <Building2 size={20} />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#202124]">{job.institution}</p>
          {job.department ? (
            <p className="truncate text-xs text-[#5f6368]">{job.department}</p>
          ) : null}
        </div>
      </div>

      <h3 className="mt-3 line-clamp-3 text-[15px] font-medium leading-snug text-[#3c4043]">
        {job.title}
      </h3>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {job.employmentType ? (
          <span className="rounded-full bg-[#f1f3f4] px-2 py-1 text-[#3c4043]">
            {job.employmentType}
          </span>
        ) : null}
        {deadline ? (
          <span className="inline-flex items-center gap-1 text-[#5f6368]">
            <CalendarClock size={14} aria-hidden />
            {deadline}
          </span>
        ) : null}
      </div>

      <div className="mt-auto space-y-2 pt-4">
        <JobStatusSelect
          className="w-full"
          value={status}
          disabled={isPending}
          onChange={(next) => {
            const previous = status;
            setStatus(next);
            startTransition(async () => {
              const result = await setJobListingStatus(job.id, next).catch(() => null);
              if (!result?.ok) setStatus(previous);
              else router.refresh();
            });
          }}
        />
        {job.applyUrl ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] px-4 text-sm font-medium text-white transition hover:bg-[#1765cc]"
          >
            <ExternalLink size={16} aria-hidden />
            {job.listingType === 1 ? t("workApply") : t("workGoTo")}
          </a>
        ) : null}
      </div>
    </article>
  );
}
