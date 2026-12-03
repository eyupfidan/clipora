"use client";

import { Building2, CalendarClock, ExternalLink, LoaderCircle, X } from "lucide-react";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeJobApplication, updateJobApplication } from "@/app/actions/job-application-actions";
import { JobStatusSelect } from "@/components/jobs/JobStatusSelect";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { JOB_APPLICATION_STATUSES, JOB_STATUS_LABEL_KEYS, type JobApplicationStatus } from "@/lib/jobs/application-status";
import type { JobApplicationItem } from "@/types/jobs";

function ApplicationCard({ application }: { application: JobApplicationItem }) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [status, setStatus] = useState(application.status);
  const [note, setNote] = useState(application.note);
  const [savedNote, setSavedNote] = useState(application.note);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const deadline = application.endDate
    ? new Date(application.endDate).toLocaleDateString(language, { day: "2-digit", month: "long", year: "numeric" })
    : null;

  function save(changes: { status?: JobApplicationStatus; note?: string }) {
    setError("");
    startTransition(async () => {
      const result = await updateJobApplication(application.id, changes);
      if (!result.ok) {
        setError(t("jobApplicationError"));
        return;
      }
      if (changes.note !== undefined) setSavedNote(changes.note);
      router.refresh();
    });
  }

  function remove() {
    setError("");
    startTransition(async () => {
      const result = await removeJobApplication(application.id);
      if (!result.ok) setError(t("jobApplicationError"));
      else router.refresh();
    });
  }

  return (
    <article className="flex flex-col rounded-xl border border-[#e0e0e0] bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {application.logoUrl ? (
          <img src={application.logoUrl} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded object-contain" />
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
            <Building2 size={20} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#202124]">{application.institution}</p>
          <h3 className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug text-[#3c4043]">{application.title}</h3>
        </div>
        <button
          type="button"
          aria-label={t("jobApplicationRemove")}
          title={t("jobApplicationRemove")}
          disabled={isPending}
          onClick={remove}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4] disabled:opacity-50"
        >
          <X size={16} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#5f6368]">
        {!application.isListingActive ? (
          <span className="rounded-full bg-[#f1f3f4] px-2 py-1">{t("jobListingClosed")}</span>
        ) : null}
        {deadline ? (
          <span className="inline-flex items-center gap-1">
            <CalendarClock size={14} aria-hidden />
            {deadline}
          </span>
        ) : null}
      </div>

      <label className="mt-3 block text-xs font-medium text-[#5f6368]">
        {t("jobApplicationNote")}
        <textarea
          value={note}
          maxLength={5000}
          rows={3}
          onChange={(event) => setNote(event.target.value)}
          onBlur={() => {
            if (note !== savedNote) save({ note });
          }}
          placeholder={t("jobApplicationNotePlaceholder")}
          className="mt-1.5 w-full resize-y rounded-lg border border-[#dadce0] bg-[#f8fafd] px-3 py-2 text-sm text-[#202124] outline-none transition focus:border-[#1a73e8] focus:bg-white"
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <JobStatusSelect
          value={status}
          allowNone={false}
          disabled={isPending}
          onChange={(next) => {
            if (!next) return;
            setStatus(next);
            save({ status: next });
          }}
        />
        {application.applyUrl ? (
          <a
            href={application.applyUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-sm font-medium text-[#1a73e8] transition hover:bg-[#f1f3f4]"
          >
            <ExternalLink size={15} aria-hidden />
            {t("workGoTo")}
          </a>
        ) : null}
        {isPending ? <LoaderCircle size={16} className="animate-spin text-[#5f6368]" aria-hidden /> : null}
      </div>
      {error ? <p role="alert" className="mt-2 text-xs text-[#c5221f]">{error}</p> : null}
    </article>
  );
}

export function JobApplicationsList({ applications }: { applications: JobApplicationItem[] }) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<JobApplicationStatus | "all">("all");
  const counts = new Map(JOB_APPLICATION_STATUSES.map((status) => [status, applications.filter((item) => item.status === status).length]));
  const visible = filter === "all" ? applications : applications.filter((item) => item.status === filter);

  if (applications.length === 0) return <EmptyState title={t("jobApplicationsEmpty")} />;

  const chip = (key: JobApplicationStatus | "all", label: string, count: number) => (
    <button
      key={key}
      type="button"
      aria-pressed={filter === key}
      onClick={() => setFilter(key)}
      className={clsx(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition",
        filter === key ? "border-[#202124] bg-[#202124] text-white" : "border-[#dadce0] text-[#3c4043] hover:bg-[#f1f3f4]"
      )}
    >
      {label}
      <span className={clsx("tabular-nums text-xs", filter === key ? "text-white/70" : "text-[#5f6368]")}>{count}</span>
    </button>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {chip("all", t("jobStatusFilterAll"), applications.length)}
        {JOB_APPLICATION_STATUSES.map((status) => chip(status, t(JOB_STATUS_LABEL_KEYS[status]), counts.get(status) ?? 0))}
      </div>
      {visible.length === 0 ? (
        <EmptyState title={t("jobApplicationsFilterEmpty")} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((application) => (
            <ApplicationCard key={application.id} application={application} />
          ))}
        </div>
      )}
    </div>
  );
}
