"use client";

import { Briefcase, Building, Building2, RefreshCw, Sliders } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { JobCard } from "@/components/jobs/JobCard";
import { JobsPagination } from "@/components/jobs/JobsPagination";
import { JobSettingsModal } from "@/components/jobs/JobSettingsModal";
import type { JobListItem, JobSector } from "@/types/jobs";

type JobsBoardProps = {
  jobs: JobListItem[];
  page: number;
  totalPages: number;
  total: number;
  lastSyncedAt: string | null;
  lastError: string;
  searchQuery?: string;
  sector: JobSector;
  cronIntervalHours?: number;
};

export function JobsBoard({
  jobs,
  page,
  totalPages,
  total,
  lastSyncedAt,
  lastError,
  searchQuery,
  sector,
  cronIntervalHours = 6
}: JobsBoardProps) {
  const staleAfterMs = cronIntervalHours * 60 * 60 * 1000;
  const { t, language } = useLanguage();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [optimisticSector, setOptimisticSector] = useState<JobSector>(sector);
  const autoTriggered = useRef(false);

  useEffect(() => {
    setOptimisticSector(sector);
    autoTriggered.current = false;
  }, [sector]);

  useEffect(() => {
    if (autoTriggered.current) return;

    const stale = !lastSyncedAt || Date.now() - new Date(lastSyncedAt).getTime() >= staleAfterMs;
    if (!stale) return;

    autoTriggered.current = true;
    void fetch(`/api/jobs/sync?sector=${sector}`, { method: "POST" })
      .then(() => router.refresh())
      .catch(() => undefined);
  }, [lastSyncedAt, router, sector, staleAfterMs]);

  async function refresh() {
    setRefreshing(true);
    setNotice("");
    try {
      const response = await fetch(`/api/jobs/sync?sector=${sector}&force=1`, { method: "POST" });
      if (response.status === 429) {
        const data = (await response.json().catch(() => null)) as { retryAfter?: number } | null;
        const seconds = data?.retryAfter && data.retryAfter > 0 ? data.retryAfter : 60;
        setNotice(t("workRateLimited").replace("{seconds}", String(seconds)));
        return;
      }
      router.refresh();
    } finally {
      setRefreshing(false);
    }
  }

  const updatedText = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString(language, {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : null;

  const buildHref = (s: JobSector) => {
    const params = new URLSearchParams();
    params.set("sector", s);
    if (searchQuery) params.set("q", searchQuery);
    return `/work?${params.toString()}`;
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
            <Briefcase size={22} />
          </span>
          <div>
            <h1 className="text-xl font-medium text-[#3c4043]">{t("work")}</h1>
            <p className="mt-1 max-w-2xl text-sm text-[#5f6368]">
              {sector === "devlet" ? t("workPublicSubtitle") : t("workPrivateSubtitle")}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-end gap-1 max-sm:items-start">
          <div className="flex items-center gap-2 max-sm:flex-wrap">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title={t("jobSettingsTitle")}
              aria-label={t("jobSettingsTitle")}
              className="inline-flex h-9 max-sm:h-auto max-sm:min-h-11 items-center gap-2 rounded-full border border-[#dadce0] px-3.5 text-sm font-medium text-[#3c4043] transition hover:bg-[#f1f3f4]"
            >
              <Sliders size={16} aria-hidden />
              <span>{t("settings")}</span>
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex h-9 max-sm:h-auto max-sm:min-h-11 items-center gap-2 rounded-full border border-[#dadce0] px-4 text-sm font-medium text-[#3c4043] transition hover:bg-[#f1f3f4] disabled:opacity-60"
            >
              <RefreshCw size={16} className={clsx(refreshing && "animate-spin")} aria-hidden />
              {refreshing ? t("workRefreshing") : t("workRefresh")}
            </button>
          </div>
          {updatedText ? (
            <span className="text-xs text-[#5f6368]">
              {t("workLastUpdated")}: {updatedText}
            </span>
          ) : null}
          {notice ? <span className="text-xs text-[#c5221f]">{notice}</span> : null}
        </div>
      </div>

      {/* Tab navigation */}
      <div className="relative mb-6 flex rounded-xl bg-[#f1f3f4] p-1">
        {/* Animated sliding indicator pill */}
        <div
          className={clsx(
            "pointer-events-none absolute inset-y-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-all duration-300 ease-out",
            optimisticSector === "devlet" ? "left-1" : "left-[50%]"
          )}
          aria-hidden
        />
        <Link
          aria-current={sector === "devlet" ? "page" : undefined}
          href={buildHref("devlet")}
          onClick={() => setOptimisticSector("devlet")}
          className={clsx(
            "relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200",
            optimisticSector === "devlet"
              ? "text-[#1a73e8]"
              : "text-[#5f6368] hover:text-[#3c4043]"
          )}
        >
          <Building size={16} aria-hidden />
          {t("workPublic")}
        </Link>
        <Link
          aria-current={sector === "ozel" ? "page" : undefined}
          href={buildHref("ozel")}
          onClick={() => setOptimisticSector("ozel")}
          className={clsx(
            "relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200",
            optimisticSector === "ozel"
              ? "text-[#1a73e8]"
              : "text-[#5f6368] hover:text-[#3c4043]"
          )}
        >
          <Building2 size={16} aria-hidden />
          {t("workPrivate")}
        </Link>
      </div>

      {lastError && lastError.length > 0 && jobs.length === 0 ? (
        <p className="mb-4 rounded-lg bg-[#fce8e6] px-4 py-3 text-sm text-[#c5221f]">{lastError}</p>
      ) : null}

      {jobs.length === 0 ? (
        <EmptyState title={searchQuery ? t("emptyWorkSearch") : t("emptyWork")} />
      ) : (
        <>
          <div
            key={`${sector}-${page}-${searchQuery ?? ""}`}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 animate-note-view-in"
          >
            {jobs.map((job, idx) => (
              <JobCard key={job.id} job={job} index={idx} />
            ))}
          </div>
          <JobsPagination page={page} totalPages={totalPages} query={searchQuery} sector={sector} />
        </>
      )}

      {total > 0 ? (
        <p className="mt-4 text-center text-xs text-[#5f6368]">
          {t("pageStatus").replace("{page}", String(page)).replace("{total}", String(totalPages))}
        </p>
      ) : null}

      <JobSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}
