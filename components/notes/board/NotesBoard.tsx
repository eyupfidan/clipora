"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getNoteDetails } from "@/app/actions/note-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { NoteEditor } from "@/components/notes/editor/NoteEditor";
import { BulkActionBar } from "@/components/notes/board/BulkActionBar";
import { NoteSelectionContext, type NoteSelection } from "@/components/notes/board/NoteSelectionContext";
import { SortableNotesGrid } from "@/components/notes/board/SortableNotesGrid";
import type { TranslationKey } from "@/lib/i18n";
import type { LabelSummary, NoteCardSummary, NotesViewMode, NoteWithLabels } from "@/types/note";

const loadNoteModal = () => import("@/components/notes/editor/NoteModal");
const NoteModal = dynamic(() =>
  import("@/components/notes/editor/NoteModal").then(({ NoteModal }) => NoteModal)
);

type NotesBoardProps = {
  notes: NoteCardSummary[];
  nextLimit: number | null;
  label?: string;
  labels: LabelSummary[];
  view: NotesViewMode;
  page: "active" | "archive" | "trash" | "label";
  heading?: string;
  headingKey?: TranslationKey;
  emptyTextKey: TranslationKey;
  searchQuery?: string;
};

export function NotesBoard({
  notes,
  nextLimit,
  label,
  labels,
  view,
  page,
  heading,
  headingKey,
  emptyTextKey,
  searchQuery,
}: NotesBoardProps) {
  const [selectedNote, setSelectedNote] = useState<NoteWithLabels | null>(null);
  const { t } = useLanguage();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [noteStatus, setNoteStatus] = useState<"loading" | "error" | null>(null);
  const latestRequest = useRef(0);
  const scope = { mode: page, label, query: searchQuery };
  const nextParams = new URLSearchParams(searchParams.toString());
  if (nextLimit !== null) nextParams.set("limit", String(nextLimit));

  async function openNote({ id }: NoteCardSummary) {
    const request = ++latestRequest.current;
    setNoteStatus("loading");

    try {
      const [note] = await Promise.all([getNoteDetails(id), loadNoteModal()]);
      if (request !== latestRequest.current) return;
      setSelectedNote(note);
      setNoteStatus(note ? null : "error");
    } catch {
      if (request === latestRequest.current) setNoteStatus("error");
    }
  }

  const pinnedNotes = notes.filter((note) => note.isPinned && page === "active");
  const otherNotes = page === "active" ? notes.filter((note) => !note.isPinned) : notes;
  const visibleIds = useMemo(
    () => page === "active"
      ? [...notes.filter((note) => note.isPinned), ...notes.filter((note) => !note.isPinned)].map((note) => note.id)
      : notes.map((note) => note.id),
    [notes, page]
  );

  const [rawSelectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const lastToggledId = useRef<string | null>(null);
  const selectedIds = useMemo(
    () => new Set([...rawSelectedIds].filter((id) => visibleIds.includes(id))),
    [rawSelectedIds, visibleIds]
  );
  const selectedNotes = notes.filter((note) => selectedIds.has(note.id));

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    lastToggledId.current = null;
  }, []);

  const toggle = useCallback((id: string, extendRange: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const anchor = lastToggledId.current;
      if (extendRange && anchor && anchor !== id && visibleIds.includes(anchor)) {
        const [from, to] = [visibleIds.indexOf(anchor), visibleIds.indexOf(id)].sort((a, b) => a - b);
        visibleIds.slice(from, to + 1).forEach((rangeId) => next.add(rangeId));
      } else if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    lastToggledId.current = id;
  }, [visibleIds]);

  useEffect(() => {
    if (selectedIds.size === 0) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("[role='dialog']")) clearSelection();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds.size, clearSelection]);

  const selection = useMemo<NoteSelection>(
    () => ({ selectedIds, isSelecting: selectedIds.size > 0, toggle }),
    [selectedIds, toggle]
  );

  return (
    <NoteSelectionContext.Provider value={selection}>
    <div className={selectedNotes.length > 0 ? "pb-20" : undefined}>
      {page === "active" ? <NoteEditor labels={labels} /> : null}
      {heading || headingKey ? (
        <h1 className="mb-6 text-xl font-medium text-[#3c4043]">
          {headingKey ? t(headingKey) : heading}
        </h1>
      ) : null}
      {page === "trash" ? (
        <p className="-mt-4 mb-6 text-sm text-[#5f6368]">{t("trashAutoDeleteNotice")}</p>
      ) : null}
      {notes.length === 0 ? (
        <EmptyState title={t(emptyTextKey)} />
      ) : (
        <div className="space-y-10">
          {pinnedNotes.length > 0 ? (
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#5f6368]">
                {t("pinned")}
              </h2>
              <SortableNotesGrid
                id={`notes-board-${page}-pinned`}
                notes={pinnedNotes}
                view={view}
                scope={scope}
                pinned={true}
                onOpen={openNote}
                searchQuery={searchQuery}
              />
            </section>
          ) : null}
          {otherNotes.length > 0 ? (
            <section>
              {pinnedNotes.length > 0 ? (
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#5f6368]">
                  {t("others")}
                </h2>
              ) : null}
              <SortableNotesGrid
                id={`notes-board-${page}-other`}
                notes={otherNotes}
                view={view}
                scope={scope}
                pinned={page === "active" ? false : undefined}
                onOpen={openNote}
                searchQuery={searchQuery}
              />
            </section>
          ) : null}
        </div>
      )}
      {nextLimit !== null ? (
        <div className="mt-6 flex justify-center">
          <Link
            href={`${pathname}?${nextParams}`}
            prefetch={false}
            replace
            scroll={false}
            className="rounded-full border border-[#dadce0] px-4 py-2 text-sm hover:bg-[#f1f3f4]"
          >
            {t("loadMoreNotes")}
          </Link>
        </div>
      ) : null}
      {noteStatus ? (
        <p
          role={noteStatus === "error" ? "alert" : "status"}
          className="fixed bottom-4 right-4 z-50 rounded-lg bg-[#202124] px-4 py-2 text-sm text-white shadow-lg"
        >
          {t(noteStatus === "error" ? "errorTitle" : "loading")}
        </p>
      ) : null}
      {selectedNote ? (
        <NoteModal key={selectedNote.id} note={selectedNote} labels={labels} onClose={() => setSelectedNote(null)} />
      ) : null}
      {selectedNotes.length > 0 ? (
        <BulkActionBar page={page} selectedNotes={selectedNotes} labels={labels} onClear={clearSelection} />
      ) : null}
    </div>
    </NoteSelectionContext.Provider>
  );
}
