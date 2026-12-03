"use client";

import {
  BookOpenText,
  CalendarDays,
  ImageIcon,
  Paperclip,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { JournalEntryModal } from "@/components/journal/JournalEntryModal";
import { JournalInsightsPanel } from "@/components/journal/JournalInsightsPanel";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  hasChecklistContent,
  parseChecklistItems,
} from "@/lib/notes/note-content";
import type { JournalInsights } from "@/lib/journal/queries";
import type { JournalMonthSummary } from "@/types/journal";

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function JournalOverview({ months, insights }: { months: JournalMonthSummary[]; insights: JournalInsights }) {
  const { language, t } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);

  function formatMonth(month: string) {
    return new Intl.DateTimeFormat(language, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${month}-01T00:00:00Z`));
  }

  function getEntryExcerpt(entry: JournalMonthSummary["latestEntry"]) {
    if (entry.title) return entry.title;
    if (hasChecklistContent(entry.content)) {
      return parseChecklistItems(entry.content)
        .map((item) => item.text)
        .filter(Boolean)
        .join(" · ");
    }
    return entry.content;
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-medium text-[#202124]">
            <BookOpenText className="text-[#f9ab00]" />
            {t("journal")}
          </h1>
          <p className="mt-2 text-sm text-[#5f6368]">{t("journalSubtitle")}</p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full bg-[#fbbc04] px-5 py-2.5 text-sm font-medium text-[#202124] shadow-sm hover:bg-[#f9ab00]"
          onClick={() => setIsCreating(true)}
        >
          <Plus size={18} />
          {t("addJournalEntry")}
        </button>
      </div>

      {months.length > 0 ? <JournalInsightsPanel insights={insights} /> : null}

      {months.length === 0 ? (
        <div className="grid min-h-[360px] place-items-center text-center text-[#5f6368]">
          <div>
            <CalendarDays
              className="mx-auto mb-5 text-[#e0e0e0]"
              size={88}
              strokeWidth={1.2}
            />
            <p className="text-xl">{t("journalEmpty")}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {months.map((month) => (
            <Link
              key={month.month}
              href={`/journal/${month.month}`}
              className="group relative overflow-hidden rounded-2xl border border-[#e0e0e0] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#fbbc04]/70 hover:shadow-[0_10px_26px_rgba(60,64,67,0.14)] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
            >
              <span
                className="absolute inset-y-0 left-0 w-1.5"
                style={{ backgroundColor: month.latestEntry.color }}
              />
              <div className="flex items-start gap-3 pl-2">
                {month.latestEntry.image ? (
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-[#f8fafd]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/journal-images/${month.latestEntry.image.id}?variant=thumbnail`}
                      alt={month.latestEntry.image.originalName}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                    />
                  </span>
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-[#f1f3f4] bg-[#fff8dc] text-[#b06000]">
                    <CalendarDays size={22} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#80868b]">
                        {month.month}
                      </p>
                      <h2 className="mt-0.5 truncate text-lg font-semibold capitalize text-[#202124]">
                        {formatMonth(month.month)}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f1f3f4] px-2.5 py-1 text-xs font-medium text-[#3c4043]">
                      {month.entryCount}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-5 text-[#5f6368] [overflow-wrap:anywhere]">
                    {getEntryExcerpt(month.latestEntry)}
                  </p>
                  {month.latestEntry.imageCount > 0 ||
                  month.latestEntry.attachmentCount > 0 ? (
                    <div className="mt-3 flex items-center gap-2 text-xs text-[#5f6368]">
                      {month.latestEntry.imageCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f3f4] px-2 py-1">
                          <ImageIcon size={13} />
                          {month.latestEntry.imageCount}
                        </span>
                      ) : null}
                      {month.latestEntry.attachmentCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f3f4] px-2 py-1">
                          <Paperclip size={13} />
                          {month.latestEntry.attachmentCount}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {isCreating ? (
        <JournalEntryModal
          initialDate={getLocalDate()}
          onClose={() => setIsCreating(false)}
        />
      ) : null}
    </div>
  );
}
