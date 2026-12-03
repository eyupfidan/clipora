"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  hardDeleteNote,
  setNoteArchived,
  setNoteContent,
  setNoteDeleted,
  setNotePinned,
} from "@/app/actions/note-actions";
import { NoteAttachmentList } from "@/components/notes/attachments/NoteAttachmentList";
import { useNoteSelection } from "@/components/notes/board/NoteSelectionContext";
import { LinkPreviewList } from "@/components/notes/cards/LinkPreviewList";
import { HighlightedText } from "@/components/notes/cards/HighlightedText";
import { NoteContentPreview } from "@/components/notes/cards/NoteContentPreview";
import { NoteToolbar } from "@/components/notes/controls/NoteToolbar";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  parseChecklistItems,
  serializeChecklistItems,
  setChecklistItemChecked,
} from "@/lib/notes/note-content";
import type { NotesViewMode, NoteCardSummary } from "@/types/note";

type NoteCardProps = {
  note: NoteCardSummary;
  view: NotesViewMode;
  onOpen: (note: NoteCardSummary) => void;
  isDragging?: boolean;
  searchQuery?: string;
};

export function NoteCard({
  note,
  view,
  onOpen,
  isDragging = false,
  searchQuery,
}: NoteCardProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const selection = useNoteSelection();
  const isSelected = selection?.selectedIds.has(note.id) ?? false;
  const isSelecting = selection?.isSelecting ?? false;
  const [hidden, setHidden] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [content, setOptimisticContent] = useOptimistic(note.content);
  const [isPending, startTransition] = useTransition();
  const textPreviewRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const preview = textPreviewRef.current;
    if (!preview) return;

    const updateOverflow = () => {
      setHasOverflow(preview.scrollHeight > preview.clientHeight + 1);
    };
    const resizeObserver = new ResizeObserver(updateOverflow);
    const mutationObserver = new MutationObserver(updateOverflow);

    updateOverflow();
    resizeObserver.observe(preview);
    mutationObserver.observe(preview, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [content]);

  function runAction(action: () => Promise<unknown>, hide = true) {
    if (hide) setIsRemoving(true);
    startTransition(async () => {
      await action();
      router.refresh();
      if (hide) {
        window.setTimeout(() => setHidden(true), 160);
      }
    });
  }

  function toggleChecklistItem(index: number, checked: boolean) {
    const items = parseChecklistItems(content);
    const nextItems = setChecklistItemChecked(items, index, checked);
    const nextContent = serializeChecklistItems(nextItems);

    startTransition(async () => {
      setOptimisticContent(nextContent);
      await setNoteContent(note.id, nextContent);
      router.refresh();
    });
  }

  if (hidden) return null;

  return (
    <div className="group/note relative">
      <article
        role="button"
        tabIndex={0}
        className={[
          "keep-colored-surface group relative flex max-h-96 w-full max-w-full cursor-pointer flex-col overflow-hidden rounded-lg border border-[#dadce0] transition-[opacity,transform,box-shadow,border-color] duration-200 animate-page-in hover:-translate-y-0.5 hover:shadow-keep focus:outline-none focus:ring-2 focus:ring-[#1a73e8]",
          isDragging
            ? "scale-[1.015] rotate-[0.35deg] shadow-[0_14px_32px_rgba(60,64,67,0.28)] ring-1 ring-black/5"
            : "",
          isRemoving ? "scale-95 opacity-0" : "scale-100 opacity-100",
          isSelected ? "border-[#202124] ring-2 ring-[#202124]" : "",
        ].join(" ")}
        style={{ backgroundColor: note.color }}
        aria-pressed={isSelecting ? isSelected : undefined}
        onMouseDown={(event) => {
          if (event.shiftKey && selection) event.preventDefault();
        }}
        onClick={(event) => {
          if (selection && (isSelecting || event.shiftKey)) {
            selection.toggle(note.id, event.shiftKey);
            return;
          }
          onOpen(note);
        }}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            if (selection && isSelecting) selection.toggle(note.id, event.shiftKey);
            else onOpen(note);
          }
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <NoteImageGrid
            className="shrink-0"
            images={note.images.map((image) => ({
              id: image.id,
              src: `/api/note-images/${image.id}?variant=thumbnail`,
              alt: image.originalName,
            }))}
          />
          {note.title || content ? (
            <div
              ref={textPreviewRef}
              className={[
                "relative flex min-h-0 shrink items-start gap-3 overflow-hidden",
                view === "grid"
                  ? "px-3 pb-3 pt-3 sm:px-5 sm:pb-4 sm:pt-5"
                  : "px-5 pb-4 pt-5",
              ].join(" ")}
            >
              <div className="min-w-0 flex-1">
                {note.title ? (
                  <h3
                    className={[
                      "whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-normal text-[#202124]",
                      view === "grid"
                        ? "text-base leading-5 sm:text-xl sm:leading-6"
                        : "text-xl leading-6",
                    ].join(" ")}
                  >
                    <HighlightedText text={note.title} query={searchQuery} />
                  </h3>
                ) : null}
                <NoteContentPreview
                  content={content}
                  compact
                  disabled={isPending}
                  onChecklistToggle={toggleChecklistItem}
                  searchQuery={searchQuery}
                />
              </div>
              {hasOverflow ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12"
                  style={{
                    background: `linear-gradient(to bottom, transparent, ${note.color} 45%)`,
                  }}
                />
              ) : null}
            </div>
          ) : null}
          <div className="shrink-0">
            <LinkPreviewList content={content} compact />
          </div>
          <NoteAttachmentList
            className="shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-4"
            items={note.attachments.map((attachment) => ({
              id: attachment.id,
              name: attachment.originalName,
              size: attachment.size,
              href: `/api/note-attachments/${attachment.id}`,
            }))}
          />
        </div>
        {note.labels.length > 0 ? (
          <div
            className={[
              "max-h-14 shrink-0 overflow-hidden flex flex-wrap",
              view === "grid"
                ? "gap-1 px-3 pb-3 pt-2 sm:gap-2 sm:px-5 sm:pb-4 sm:pt-3"
                : "gap-2 px-5 pb-4 pt-3",
            ].join(" ")}
          >
            {note.labels.map((label) => (
              <span
                key={label.id}
                className="max-w-full truncate rounded-full bg-black/10 px-3 py-1 text-xs"
              >
                {label.name}
              </span>
            ))}
          </div>
        ) : null}
        <div
          className={[
            "z-10 w-fit rounded-full bg-white/90 opacity-100 shadow-sm transition md:opacity-0 md:group-hover:opacity-100",
            "absolute right-2 top-2",
            isSelecting ? "hidden" : "",
          ].join(" ")}
        >
          <NoteToolbar
            compact
            isPinned={note.isPinned}
            isArchived={note.isArchived}
            isDeleted={note.isDeleted}
            disabled={isPending}
            onPin={() =>
              runAction(() => setNotePinned(note.id, !note.isPinned), false)
            }
            onArchive={() =>
              runAction(() => setNoteArchived(note.id, !note.isArchived))
            }
            onDelete={() => runAction(() => setNoteDeleted(note.id, true))}
            onRestore={() => runAction(() => setNoteDeleted(note.id, false))}
            onHardDelete={() => runAction(() => hardDeleteNote(note.id))}
          />
        </div>
      </article>
      {selection ? (
        <button
          type="button"
          aria-label={t("selectNote")}
          aria-pressed={isSelected}
          title={t("selectNote")}
          className={[
            "absolute left-0 top-0 z-20 grid h-7 w-7 -translate-x-1/3 -translate-y-1/3 place-items-center rounded-full border-2 shadow-sm transition-opacity max-sm:h-8 max-sm:w-8 max-sm:-translate-x-1/2 max-sm:-translate-y-1/2",
            isSelected
              ? "border-[#202124] bg-[#202124] text-white opacity-100"
              : "border-[#5f6368]/70 bg-white text-transparent hover:border-[#202124] hover:text-[#5f6368]",
            isSelected || isSelecting ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover/note:opacity-100 md:group-focus-within/note:opacity-100",
          ].join(" ")}
          onClick={(event) => {
            event.stopPropagation();
            selection.toggle(note.id, event.shiftKey);
          }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Check size={16} strokeWidth={3} />
        </button>
      ) : null}
    </div>
  );
}
