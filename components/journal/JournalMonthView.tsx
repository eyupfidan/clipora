"use client";

import { ArrowLeft, CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { JournalEntryModal } from "@/components/journal/JournalEntryModal";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { JournalEntrySummary } from "@/types/journal";

function getInitialDate(month: string) {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  const today = new Date(now.getTime() - offset).toISOString().slice(0, 10);
  return today.startsWith(month) ? today : `${month}-01`;
}

export function JournalMonthView({ month, entries }: { month: string; entries: JournalEntrySummary[] }) {
  const { language, t } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntrySummary | null>(null);
  const monthTitle = new Intl.DateTimeFormat(language, {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${month}-01T00:00:00Z`));

  function formatDay(entryDate: string) {
    return new Intl.DateTimeFormat(language, {
      day: "numeric",
      month: "long",
      weekday: "long",
      timeZone: "UTC"
    }).format(new Date(`${entryDate}T00:00:00Z`));
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/journal" className="mb-5 inline-flex items-center gap-2 text-sm text-[#5f6368] hover:text-[#202124]">
        <ArrowLeft size={18} />
        {t("backToJournal")}
      </Link>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6368]">{t("journal")}</p>
          <h1 className="mt-1 text-2xl font-medium capitalize text-[#202124]">{monthTitle}</h1>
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

      {entries.length === 0 ? (
        <div className="grid min-h-[340px] place-items-center text-center text-[#5f6368]">
          <div>
            <CalendarDays className="mx-auto mb-5 text-[#e0e0e0]" size={88} strokeWidth={1.2} />
            <p className="text-xl">{t("journalMonthEmpty")}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="min-h-52 rounded-xl border border-[#dadce0] bg-[#fffdf7] p-5 text-left transition hover:-translate-y-0.5 hover:shadow-keep focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
              onClick={() => setSelectedEntry(entry)}
            >
              <time dateTime={entry.entryDate} className="text-xs font-semibold capitalize tracking-wide text-[#5f6368]">
                {formatDay(entry.entryDate)}
              </time>
              {entry.title ? <h2 className="mt-3 text-lg font-medium text-[#202124]">{entry.title}</h2> : null}
              <p className="mt-3 line-clamp-6 whitespace-pre-wrap break-words text-sm leading-6 text-[#3c4043]">
                {entry.content}
              </p>
            </button>
          ))}
        </div>
      )}

      {isCreating ? (
        <JournalEntryModal initialDate={getInitialDate(month)} onClose={() => setIsCreating(false)} />
      ) : null}
      {selectedEntry ? (
        <JournalEntryModal
          entry={selectedEntry}
          initialDate={selectedEntry.entryDate}
          onClose={() => setSelectedEntry(null)}
        />
      ) : null}
    </div>
  );
}
