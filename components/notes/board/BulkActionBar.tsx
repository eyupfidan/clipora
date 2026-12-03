"use client";

import {
  Archive,
  ArchiveRestore,
  Check,
  LoaderCircle,
  Palette,
  Pin,
  PinOff,
  RotateCcw,
  Tag,
  Trash2,
  X
} from "lucide-react";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  bulkHardDeleteNotes,
  bulkUpdateNotes,
  type BulkNoteOperation,
  type BulkNoteResult
} from "@/app/actions/bulk-note-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import { NOTE_COLORS } from "@/lib/notes/colors";
import type { LabelSummary, NoteCardSummary } from "@/types/note";

type BulkActionBarProps = {
  page: "active" | "archive" | "trash" | "label";
  selectedNotes: NoteCardSummary[];
  labels: LabelSummary[];
  onClear: () => void;
};

type OpenMenu = "color" | "label" | null;

export function BulkActionBar({ page, selectedNotes, labels, onClear }: BulkActionBarProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const confirm = useConfirmDialog();
  const [isPending, startTransition] = useTransition();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [error, setError] = useState("");
  const barRef = useRef<HTMLDivElement>(null);
  const ids = selectedNotes.map((note) => note.id);
  const allPinned = selectedNotes.every((note) => note.isPinned);
  const allArchived = selectedNotes.every((note) => note.isArchived);

  useEffect(() => {
    if (!openMenu) return;
    function handlePointerDown(event: PointerEvent) {
      if (!barRef.current?.contains(event.target as Node)) setOpenMenu(null);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [openMenu]);

  function run(action: () => Promise<BulkNoteResult>) {
    setError("");
    setOpenMenu(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(t("bulkActionError"));
          return;
        }
        onClear();
        router.refresh();
      } catch {
        setError(t("bulkActionError"));
      }
    });
  }

  function update(operation: BulkNoteOperation) {
    run(() => bulkUpdateNotes(ids, operation));
  }

  async function hardDelete() {
    const confirmed = await confirm({
      message: t("bulkHardDeleteConfirm").replace("{count}", String(ids.length)),
      confirmLabel: t("hardDeleteNote")
    });
    if (confirmed) run(() => bulkHardDeleteNotes(ids));
  }

  const buttonClass =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white disabled:opacity-50";

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
      <div
        ref={barRef}
        role="toolbar"
        aria-label={t("selectedNotesCount").replace("{count}", String(ids.length))}
        className="pointer-events-auto relative flex max-w-full items-center gap-0.5 rounded-full bg-[#202124] py-1 pl-1 pr-2 text-white shadow-[0_10px_30px_rgba(0,0,0,0.3)] animate-page-in"
      >
        <button type="button" aria-label={t("clearSelection")} title={t("clearSelection")} className={buttonClass} onClick={onClear}>
          <X size={18} />
        </button>
        <span className="mr-1 whitespace-nowrap px-1 text-sm font-medium tabular-nums">
          {t("selectedNotesCount").replace("{count}", String(ids.length))}
        </span>
        <span className="mx-1 h-6 w-px bg-white/20" aria-hidden />

        {page === "trash" ? (
          <>
            <button type="button" aria-label={t("restoreNote")} title={t("restoreNote")} className={buttonClass} disabled={isPending} onClick={() => update({ type: "restore" })}>
              <RotateCcw size={18} />
            </button>
            <button type="button" aria-label={t("hardDeleteNote")} title={t("hardDeleteNote")} className={buttonClass} disabled={isPending} onClick={hardDelete}>
              <Trash2 size={18} />
            </button>
          </>
        ) : (
          <>
            {page !== "archive" ? (
              <button
                type="button"
                aria-label={allPinned ? t("unpin") : t("pin")}
                title={allPinned ? t("unpin") : t("pin")}
                className={buttonClass}
                disabled={isPending}
                onClick={() => update({ type: "pin", value: !allPinned })}
              >
                {allPinned ? <PinOff size={18} /> : <Pin size={18} />}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={t("changeColor")}
              title={t("changeColor")}
              aria-expanded={openMenu === "color"}
              className={clsx(buttonClass, openMenu === "color" && "bg-white/15")}
              disabled={isPending}
              onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
            >
              <Palette size={18} />
            </button>
            {labels.length > 0 ? (
              <button
                type="button"
                aria-label={t("addLabel")}
                title={t("addLabel")}
                aria-expanded={openMenu === "label"}
                className={clsx(buttonClass, openMenu === "label" && "bg-white/15")}
                disabled={isPending}
                onClick={() => setOpenMenu(openMenu === "label" ? null : "label")}
              >
                <Tag size={18} />
              </button>
            ) : null}
            <button
              type="button"
              aria-label={allArchived ? t("unarchiveNote") : t("archiveNote")}
              title={allArchived ? t("unarchiveNote") : t("archiveNote")}
              className={buttonClass}
              disabled={isPending}
              onClick={() => update({ type: "archive", value: !allArchived })}
            >
              {allArchived ? <ArchiveRestore size={18} /> : <Archive size={18} />}
            </button>
            <button type="button" aria-label={t("deleteNote")} title={t("deleteNote")} className={buttonClass} disabled={isPending} onClick={() => update({ type: "trash" })}>
              <Trash2 size={18} />
            </button>
          </>
        )}

        {isPending ? <LoaderCircle size={18} className="ml-1 animate-spin text-white/70" aria-hidden /> : null}

        {openMenu === "color" ? (
          <div className="absolute bottom-full left-1/2 mb-2 grid w-max -translate-x-1/2 grid-cols-7 gap-1.5 rounded-2xl border border-[#dadce0] bg-white p-2.5 shadow-lg">
            {NOTE_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.name}
                aria-label={color.name}
                className="h-8 w-8 rounded-full border border-[#dadce0] transition hover:scale-110"
                style={{ backgroundColor: color.value }}
                onClick={() => update({ type: "color", color: color.value })}
              />
            ))}
          </div>
        ) : null}

        {openMenu === "label" ? (
          <ul className="absolute bottom-full left-1/2 mb-2 max-h-72 w-56 -translate-x-1/2 overflow-y-auto rounded-2xl border border-[#dadce0] bg-white py-1.5 text-sm text-[#202124] shadow-lg">
            {labels.map((label) => {
              const allHaveLabel = selectedNotes.every((note) => note.labels.some((item) => item.id === label.id));
              return (
                <li key={label.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left hover:bg-[#f1f3f4] disabled:text-[#9aa0a6]"
                    disabled={allHaveLabel}
                    onClick={() => update({ type: "addLabel", labelId: label.id })}
                  >
                    <Tag size={15} className="shrink-0 text-[#5f6368]" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{label.name}</span>
                    {allHaveLabel ? <Check size={15} className="shrink-0" aria-hidden /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {error ? (
          <p role="alert" className="absolute bottom-full left-1/2 mb-2 w-max max-w-xs -translate-x-1/2 rounded-lg bg-[#fce8e6] px-3 py-2 text-sm text-[#b3261e] shadow">
            {error}
          </p>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
