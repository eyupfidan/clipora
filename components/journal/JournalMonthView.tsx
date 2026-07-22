"use client";

import { ArrowLeft, CalendarDays, ImageIcon, LoaderCircle, Paperclip, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteJournalEntry } from "@/app/actions/journal-actions";
import { JournalEntryModal } from "@/components/journal/JournalEntryModal";
import { NoteContentPreview } from "@/components/notes/cards/NoteContentPreview";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { JournalEntrySummary } from "@/types/journal";

function getInitialDate(month: string) {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  const today = new Date(now.getTime() - offset).toISOString().slice(0, 10);
  return today.startsWith(month) ? today : `${month}-01`;
}

export function JournalMonthView({ month, entries }: { month: string; entries: JournalEntrySummary[] }) {
  const router = useRouter();
  const { language, t } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntrySummary | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();
  const monthTitle = new Intl.DateTimeFormat(language, {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${month}-01T00:00:00Z`));

  function getDeleteErrorMessage(errorCode?: string) {
    if (errorCode === "NOT_FOUND") return t("journalEntryNotFound");
    return t("journalSaveError");
  }

  function removeEntry(entry: JournalEntrySummary) {
    if (!window.confirm(t("deleteJournalEntryConfirm"))) return;

    setDeleteError("");
    setDeletingEntryId(entry.id);
    startDeleteTransition(async () => {
      const result = await deleteJournalEntry(entry.id);
      if (!result.ok) {
        setDeleteError(getDeleteErrorMessage(result.error));
        setDeletingEntryId(null);
        return;
      }

      router.refresh();
      setSelectedEntry((currentEntry) => (currentEntry?.id === entry.id ? null : currentEntry));
      setDeletingEntryId(null);
    });
  }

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

      {deleteError ? <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{deleteError}</p> : null}

      {entries.length === 0 ? (
        <div className="grid min-h-[340px] place-items-center text-center text-[#5f6368]">
          <div>
            <CalendarDays className="mx-auto mb-5 text-[#e0e0e0]" size={88} strokeWidth={1.2} />
            <p className="text-xl">{t("journalMonthEmpty")}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => (
            <article
              key={entry.id}
              role="button"
              tabIndex={0}
              className="group relative min-h-60 cursor-pointer overflow-hidden rounded-2xl border border-[#dadce0] text-left shadow-sm transition hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(60,64,67,0.18)] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]"
              style={{ backgroundColor: entry.color }}
              onClick={() => setSelectedEntry(entry)}
              onKeyDown={(event) => {
                if (event.key === "Enter") setSelectedEntry(entry);
              }}
            >
              <button
                type="button"
                aria-label={t("deleteJournalEntry")}
                title={t("deleteJournalEntry")}
                className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/80 text-[#d93025] opacity-100 shadow-sm backdrop-blur transition hover:bg-[#fce8e6] disabled:opacity-60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                onClick={(event) => {
                  event.stopPropagation();
                  removeEntry(entry);
                }}
                onMouseDown={(event) => event.stopPropagation()}
                disabled={isDeleting && deletingEntryId === entry.id}
              >
                {isDeleting && deletingEntryId === entry.id ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={17} />
                )}
              </button>
              <NoteImageGrid
                images={entry.images.map((image) => ({
                  id: image.id,
                  src: `/api/journal-images/${image.id}?variant=thumbnail`,
                  alt: image.originalName
                }))}
              />
              <div className="p-5">
                <div className="flex items-start gap-3 border-b border-black/10 pb-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/60 text-center shadow-sm">
                    <span className="text-xl font-semibold leading-none text-[#b06000]">{Number(entry.entryDate.slice(8, 10))}</span>
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <time dateTime={entry.entryDate} className="text-xs font-semibold capitalize tracking-wide text-[#5f6368]">
                      {formatDay(entry.entryDate)}
                    </time>
                    {entry.title ? <h2 className="mt-1 line-clamp-2 text-lg font-medium text-[#202124]">{entry.title}</h2> : null}
                  </div>
                </div>
                <div className="line-clamp-[10] text-[#3c4043]">
                  <NoteContentPreview content={entry.content} compact disabled />
                </div>
                {entry.images.length > 0 || entry.attachments.length > 0 ? (
                  <div className="mt-4 flex items-center gap-3 border-t border-black/10 pt-3 text-xs text-[#5f6368]">
                    {entry.images.length > 0 ? (
                      <span className="inline-flex items-center gap-1"><ImageIcon size={14} />{entry.images.length}</span>
                    ) : null}
                    {entry.attachments.length > 0 ? (
                      <span className="inline-flex items-center gap-1"><Paperclip size={14} />{entry.attachments.length}</span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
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
