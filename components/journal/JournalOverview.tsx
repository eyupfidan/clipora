"use client";

import { BookOpenText, CalendarDays, ImageIcon, Paperclip, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { JournalEntryModal } from "@/components/journal/JournalEntryModal";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { hasChecklistContent, parseChecklistItems } from "@/lib/notes/note-content";
import type { JournalMonthSummary } from "@/types/journal";

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function JournalOverview({ months }: { months: JournalMonthSummary[] }) {
  const { language, t } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);

  function formatMonth(month: string) {
    return new Intl.DateTimeFormat(language, { month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(`${month}-01T00:00:00Z`));
  }

  function getEntryExcerpt(entry: JournalMonthSummary["latestEntry"]) {
    if (entry.title) return entry.title;
    if (hasChecklistContent(entry.content)) {
      return parseChecklistItems(entry.content).map((item) => item.text).filter(Boolean).join(" · ");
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

      {months.length === 0 ? (
        <div className="grid min-h-[360px] place-items-center text-center text-[#5f6368]">
          <div>
            <CalendarDays className="mx-auto mb-5 text-[#e0e0e0]" size={88} strokeWidth={1.2} />
            <p className="text-xl">{t("journalEmpty")}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {months.map((month) => (
            <Link
              key={month.month}
              href={`/journal/${month.month}`}
              className="group relative min-h-64 overflow-hidden rounded-r-2xl rounded-l-md border border-[#c7c7c7] pl-5 shadow-[0_3px_10px_rgba(60,64,67,0.16)] transition hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(60,64,67,0.22)] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
              style={{ backgroundColor: month.latestEntry.color }}
            >
              <span className="absolute inset-y-0 left-0 w-5 border-r border-black/15 bg-black/10 shadow-[inset_-3px_0_5px_rgba(0,0,0,0.08)]" />
              {month.latestEntry.images[0] ? (
                <div className="h-28 overflow-hidden border-b border-black/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/journal-images/${month.latestEntry.images[0].id}?variant=thumbnail`}
                    alt={month.latestEntry.images[0].originalName}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <div className="h-16 bg-gradient-to-r from-white/35 to-transparent" />
              )}
              <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6368]">{month.month}</p>
                  <h2 className="mt-1 text-xl font-medium capitalize text-[#202124]">{formatMonth(month.month)}</h2>
                </div>
                <CalendarDays className="text-[#5f6368] transition group-hover:text-[#1a73e8]" size={24} />
              </div>
              <p className="mt-4 text-sm font-medium text-[#3c4043]">
                {t("journalEntriesCount").replace("{count}", String(month.entryCount))}
              </p>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-5 text-[#5f6368]">
                {getEntryExcerpt(month.latestEntry)}
              </p>
              {month.latestEntry.images.length > 0 || month.latestEntry.attachments.length > 0 ? (
                <div className="mt-4 flex items-center gap-3 text-xs text-[#5f6368]">
                  {month.latestEntry.images.length > 0 ? (
                    <span className="inline-flex items-center gap-1"><ImageIcon size={14} />{month.latestEntry.images.length}</span>
                  ) : null}
                  {month.latestEntry.attachments.length > 0 ? (
                    <span className="inline-flex items-center gap-1"><Paperclip size={14} />{month.latestEntry.attachments.length}</span>
                  ) : null}
                </div>
              ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}

      {isCreating ? (
        <JournalEntryModal initialDate={getLocalDate()} onClose={() => setIsCreating(false)} />
      ) : null}
    </div>
  );
}
