"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { JobSector } from "@/types/jobs";

type JobsPaginationProps = {
  page: number;
  totalPages: number;
  query?: string;
  sector?: JobSector;
};

function getPageWindow(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function JobsPagination({ page, totalPages, query, sector = "devlet" }: JobsPaginationProps) {
  const { t } = useLanguage();

  if (totalPages <= 1) return null;

  const buildHref = (target: number) => {
    const params = new URLSearchParams();
    params.set("sector", sector);
    if (query) params.set("q", query);
    if (target > 1) params.set("page", String(target));
    return `/work?${params.toString()}`;
  };

  const window = getPageWindow(page, totalPages);
  const linkClass =
    "flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm text-[#3c4043] transition hover:bg-[#f1f3f4]";

  return (
    <nav
      aria-label={t("pageStatus").replace("{page}", String(page)).replace("{total}", String(totalPages))}
      className="mt-8 flex flex-wrap items-center justify-center gap-1"
    >
      {page > 1 ? (
        <Link href={buildHref(page - 1)} className={linkClass} aria-label={t("previousPage")}>
          <ChevronLeft size={18} aria-hidden />
          <span className="ml-1 hidden sm:inline">{t("previousPage")}</span>
        </Link>
      ) : null}

      {window.map((entry, index) =>
        entry === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-2 text-[#5f6368]">
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={buildHref(entry)}
            aria-current={entry === page ? "page" : undefined}
            className={clsx(
              linkClass,
              entry === page && "bg-[#feefc3] font-medium text-[#202124] hover:bg-[#feefc3]"
            )}
          >
            {entry}
          </Link>
        )
      )}

      {page < totalPages ? (
        <Link href={buildHref(page + 1)} className={linkClass} aria-label={t("nextPage")}>
          <span className="mr-1 hidden sm:inline">{t("nextPage")}</span>
          <ChevronRight size={18} aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}
