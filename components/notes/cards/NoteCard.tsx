"use client";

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
import { LinkPreviewList } from "@/components/notes/cards/LinkPreviewList";
import { HighlightedText } from "@/components/notes/cards/HighlightedText";
import { NoteContentPreview } from "@/components/notes/cards/NoteContentPreview";
import { NoteToolbar } from "@/components/notes/controls/NoteToolbar";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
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
    <article
      role="button"
      tabIndex={0}
      className={[
        "keep-colored-surface group relative flex max-h-96 w-full max-w-full cursor-pointer flex-col overflow-hidden rounded-lg border border-[#dadce0] transition-[opacity,transform,box-shadow,border-color] duration-200 animate-page-in hover:-translate-y-0.5 hover:shadow-keep focus:outline-none focus:ring-2 focus:ring-[#1a73e8]",
        isDragging
          ? "scale-[1.015] rotate-[0.35deg] shadow-[0_14px_32px_rgba(60,64,67,0.28)] ring-1 ring-black/5"
          : "",
        isRemoving ? "scale-95 opacity-0" : "scale-100 opacity-100",
      ].join(" ")}
      style={{ backgroundColor: note.color }}
      onClick={() => onOpen(note)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onOpen(note);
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
  );
}
