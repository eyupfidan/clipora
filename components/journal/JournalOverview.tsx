"use client";

import { BookOpenText, CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { JournalEntryModal } from "@/components/journal/JournalEntryModal";
import { useLanguage } from "@/components/providers/LanguageProvider";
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {months.map((month, index) => (
            <Link
              key={month.month}
              href={`/journal/${month.month}`}
              className="group min-h-48 rounded-xl border border-[#dadce0] p-5 transition hover:-translate-y-0.5 hover:shadow-keep focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
              style={{ backgroundColor: ["#fff8e1", "#e8f0fe", "#f3e8fd", "#e6f4ea"][index % 4] }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6368]">{month.month}</p>
                  <h2 className="mt-1 text-xl font-medium capitalize text-[#202124]">{formatMonth(month.month)}</h2>
                </div>
                <CalendarDays className="text-[#5f6368] transition group-hover:text-[#1a73e8]" size={24} />
              </div>
              <p className="mt-5 text-sm font-medium text-[#3c4043]">
                {t("journalEntriesCount").replace("{count}", String(month.entryCount))}
              </p>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-5 text-[#5f6368]">
                {month.latestEntry.title || month.latestEntry.content}
              </p>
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
