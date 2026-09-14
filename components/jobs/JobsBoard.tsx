"use client";

import { Briefcase, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { JobCard } from "@/components/jobs/JobCard";
import { JobsPagination } from "@/components/jobs/JobsPagination";
import type { JobListItem } from "@/types/jobs";

const staleAfterMs = 6 * 60 * 60 * 1000;

type JobsBoardProps = {
  jobs: JobListItem[];
  page: number;
  totalPages: number;
  total: number;
  lastSyncedAt: string | null;
  lastError: string;
  searchQuery?: string;
};

export function JobsBoard({
  jobs,
  page,
  totalPages,
  total,
  lastSyncedAt,
  lastError,
  searchQuery
}: JobsBoardProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const autoTriggered = useRef(false);

  useEffect(() => {
    if (autoTriggered.current) return;

    const stale = !lastSyncedAt || Date.now() - new Date(lastSyncedAt).getTime() >= staleAfterMs;
    if (!stale) return;

    autoTriggered.current = true;
    void fetch("/api/jobs/sync", { method: "POST" })
      .then(() => router.refresh())
      .catch(() => undefined);
  }, [lastSyncedAt, router]);

  async function refresh() {
    setRefreshing(true);
    setNotice("");
    try {
      const response = await fetch("/api/jobs/sync?force=1", { method: "POST" });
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

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
            <Briefcase size={22} />
          </span>
          <div>
            <h1 className="text-xl font-medium text-[#3c4043]">{t("work")}</h1>
            <p className="mt-1 max-w-2xl text-sm text-[#5f6368]">{t("workSubtitle")}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#dadce0] px-4 text-sm font-medium text-[#3c4043] transition hover:bg-[#f1f3f4] disabled:opacity-60"
          >
            <RefreshCw size={16} className={clsx(refreshing && "animate-spin")} aria-hidden />
            {refreshing ? t("workRefreshing") : t("workRefresh")}
          </button>
          {updatedText ? (
            <span className="text-xs text-[#5f6368]">
              {t("workLastUpdated")}: {updatedText}
            </span>
          ) : null}
          {notice ? <span className="text-xs text-[#c5221f]">{notice}</span> : null}
        </div>
      </div>

      {lastError && lastError.length > 0 && jobs.length === 0 ? (
        <p className="mb-4 rounded-lg bg-[#fce8e6] px-4 py-3 text-sm text-[#c5221f]">{lastError}</p>
      ) : null}

      {jobs.length === 0 ? (
        <EmptyState title={searchQuery ? t("emptyWorkSearch") : t("emptyWork")} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
          <JobsPagination page={page} totalPages={totalPages} query={searchQuery} />
        </>
      )}

      {total > 0 ? (
        <p className="mt-4 text-center text-xs text-[#5f6368]">
          {t("pageStatus").replace("{page}", String(page)).replace("{total}", String(totalPages))}
        </p>
      ) : null}
    </div>
  );
}
