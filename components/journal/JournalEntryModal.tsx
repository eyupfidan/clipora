"use client";

import { LoaderCircle, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useState, useTransition } from "react";
import {
  createJournalEntry,
  deleteJournalEntry,
  updateJournalEntry
} from "@/app/actions/journal-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n";
import type { JournalEntrySummary } from "@/types/journal";

type JournalEntryModalProps = {
  entry?: JournalEntrySummary;
  initialDate: string;
  onClose: () => void;
};

const errorKeys: Record<string, TranslationKey> = {
  INVALID_DATE: "invalidJournalDate",
  EMPTY_ENTRY: "emptyJournalEntry",
  DUPLICATE_DATE: "duplicateJournalDate",
  NOT_FOUND: "journalEntryNotFound"
};

export function JournalEntryModal({ entry, initialDate, onClose }: JournalEntryModalProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const [entryDate, setEntryDate] = useState(entry?.entryDate ?? initialDate);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isPending, onClose]);

  function getErrorMessage(errorCode?: string) {
    if (!errorCode) return t("journalSaveError");
    return t(errorKeys[errorCode] ?? "journalSaveError");
  }

  function save() {
    startTransition(async () => {
      try {
        const input = { entryDate, title, content };
        const result = entry
          ? await updateJournalEntry(entry.id, input)
          : await createJournalEntry(input);

        if (!result.ok) {
          setError(getErrorMessage(result.error));
          return;
        }

        router.refresh();
        onClose();
      } catch {
        setError(t("journalSaveError"));
      }
    });
  }

  function remove() {
    if (!entry || !window.confirm(t("deleteJournalEntryConfirm"))) return;

    startTransition(async () => {
      const result = await deleteJournalEntry(entry.id);
      if (!result.ok) {
        setError(getErrorMessage(result.error));
        return;
      }
      router.refresh();
      onClose();
    });
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex animate-fade-in items-center justify-center overflow-y-auto bg-black/55 p-4"
      onMouseDown={() => !isPending && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-entry-modal-title"
        className="relative my-auto w-full max-w-2xl animate-modal-panel-in rounded-xl border border-[#dadce0] bg-[#fffdf7] p-5 shadow-keep sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label={t("close")}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-[#5f6368] hover:bg-black/10"
          onClick={onClose}
          disabled={isPending}
        >
          <X size={20} />
        </button>
        <h2 id="journal-entry-modal-title" className="pr-10 text-xl font-medium text-[#202124]">
          {entry ? t("editJournalEntry") : t("addJournalEntry")}
        </h2>
        <div className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-[#3c4043]">
            <span className="mb-1.5 block">{t("journalDate")}</span>
            <input
              type="date"
              value={entryDate}
              onChange={(event) => setEntryDate(event.target.value)}
              className="h-11 w-full rounded-lg border border-[#dadce0] bg-white px-3 outline-none focus:border-[#1a73e8] sm:w-auto"
            />
          </label>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("journalEntryTitle")}
            className="w-full border-b border-[#dadce0] bg-transparent px-1 py-3 text-lg font-medium outline-none focus:border-[#1a73e8]"
            autoFocus
          />
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={t("journalEntryPlaceholder")}
            rows={10}
            className="w-full resize-y rounded-lg border border-[#dadce0] bg-white/70 p-3 text-sm leading-6 outline-none focus:border-[#1a73e8]"
          />
        </div>
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        <div className="mt-5 flex items-center justify-between gap-3">
          {entry ? (
            <button
              type="button"
              aria-label={t("deleteJournalEntry")}
              title={t("deleteJournalEntry")}
              className="grid h-10 w-10 place-items-center rounded-full text-[#d93025] hover:bg-[#fce8e6]"
              onClick={remove}
              disabled={isPending}
            >
              <Trash2 size={19} />
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded px-4 py-2 text-sm font-medium hover:bg-black/10"
              onClick={onClose}
              disabled={isPending}
            >
              {t("close")}
            </button>
            <button
              type="button"
              className="flex min-w-24 items-center justify-center gap-2 rounded-lg bg-[#fbbc04] px-5 py-2 text-sm font-medium text-[#202124] hover:bg-[#f9ab00] disabled:opacity-60"
              onClick={save}
              disabled={isPending || (!title.trim() && !content.trim()) || !entryDate}
            >
              {isPending ? <LoaderCircle size={16} className="animate-spin" /> : null}
              {isPending ? t("saving") : t("save")}
            </button>
          </div>
        </div>
      </section>
    </div>,
    document.body
  );
}
