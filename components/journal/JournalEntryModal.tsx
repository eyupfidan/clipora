"use client";

import {
  ImageIcon,
  ListChecks,
  LoaderCircle,
  Paperclip,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { keepFocusInside } from "@/components/ui/overlay-focus";
import { useMobileOverlay } from "@/components/ui/use-mobile-overlay";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  createJournalEntry,
  deleteJournalEntry,
  updateJournalEntry,
} from "@/app/actions/journal-actions";
import { NoteAttachmentList } from "@/components/notes/attachments/NoteAttachmentList";
import {
  useNoteAttachmentDraft,
  type NoteAttachmentDraftError,
} from "@/components/notes/attachments/useNoteAttachmentDraft";
import { LinkPreviewList } from "@/components/notes/cards/LinkPreviewList";
import { ColorPicker } from "@/components/notes/controls/ColorPicker";
import { AutoResizeTextarea } from "@/components/notes/editor/AutoResizeTextarea";
import { ChecklistEditor } from "@/components/notes/editor/ChecklistEditor";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import {
  useNoteImageDraft,
  type NoteImageDraftError,
} from "@/components/notes/images/useNoteImageDraft";
import { JournalDatePicker } from "@/components/journal/JournalDatePicker";
import { MoodPicker } from "@/components/journal/MoodPicker";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { TranslationKey } from "@/lib/i18n";
import { NOTE_IMAGE_ACCEPT } from "@/lib/notes/image-constants";
import {
  checklistItemsToText,
  hasChecklistContent,
  parseChecklistItems,
  serializeChecklistItems,
  textToChecklistItems,
} from "@/lib/notes/note-content";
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
  NOT_FOUND: "journalEntryNotFound",
};

export function JournalEntryModal({
  entry,
  initialDate,
  onClose,
}: JournalEntryModalProps) {
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  useMobileOverlay(overlayRef, panelRef, titleInputRef);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const initialContent = entry?.content ?? "";
  const [entryDate, setEntryDate] = useState(entry?.entryDate ?? initialDate);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(initialContent);
  const [color, setColor] = useState(entry?.color ?? "#fffdf7");
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [isChecklist, setIsChecklist] = useState(
    hasChecklistContent(initialContent),
  );
  const [checklistItems, setChecklistItems] = useState(() => {
    const parsedItems = parseChecklistItems(initialContent);
    return parsedItems.length > 0
      ? parsedItems
      : textToChecklistItems(initialContent);
  });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const { t } = useLanguage();
  const confirm = useConfirmDialog();
  const {
    storedImages,
    pendingImages,
    addFiles,
    removeStoredImage,
    removePendingImage,
    createImageFormData,
  } = useNoteImageDraft(entry?.images);
  const {
    storedAttachments,
    pendingAttachments,
    uploadProgress,
    addAttachmentFiles: addDraftAttachmentFiles,
    removeStoredAttachment,
    removePendingAttachment,
    startAttachmentUploadProgress,
    completeAttachmentUploadProgress,
    resetAttachmentUploadProgress,
    createAttachmentFormData,
  } = useNoteAttachmentDraft(entry?.attachments);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !isPending) onClose();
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

  function getImageErrorMessage(imageError: NoteImageDraftError) {
    if (imageError === "count") return t("imageLimit");
    if (imageError === "size") return t("imageTooLarge");
    return t("unsupportedImage");
  }

  function addImageFiles(files: FileList | File[]) {
    const imageError = addFiles(files);
    if (imageError) {
      setError(getImageErrorMessage(imageError));
      return;
    }
    setError("");
  }

  function getAttachmentErrorMessage(
    attachmentError: NoteAttachmentDraftError,
  ) {
    if (attachmentError === "count") return t("fileLimit");
    if (attachmentError === "size") return t("fileTooLarge");
    return t("unsupportedFile");
  }

  function addAttachmentFiles(files: FileList | File[]) {
    const attachmentError = addDraftAttachmentFiles(files);
    if (attachmentError) {
      setError(getAttachmentErrorMessage(attachmentError));
      return;
    }
    setError("");
  }

  function save() {
    const nextContent = isChecklist
      ? serializeChecklistItems(checklistItems)
      : content;
    const input = {
      entryDate,
      title,
      content: nextContent,
      color,
      mood,
      imageIds: storedImages.map((image) => image.id),
      attachmentIds: storedAttachments.map((attachment) => attachment.id),
    };

    startAttachmentUploadProgress();
    startTransition(async () => {
      try {
        const result = entry
          ? await updateJournalEntry(
              entry.id,
              input,
              createImageFormData(),
              createAttachmentFormData(),
            )
          : await createJournalEntry(
              input,
              createImageFormData(),
              createAttachmentFormData(),
            );

        if (!result.ok) {
          resetAttachmentUploadProgress();
          setError(getErrorMessage(result.error));
          return;
        }

        completeAttachmentUploadProgress();
        if (pendingAttachments.length > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, 220));
        }
        router.refresh();
        onClose();
      } catch {
        resetAttachmentUploadProgress();
        setError(t("journalSaveError"));
      }
    });
  }

  async function remove() {
    if (!entry) return;
    const confirmed = await confirm({
      message: t("deleteJournalEntryConfirm"),
      confirmLabel: t("deleteJournalEntry")
    });
    if (!confirmed) return;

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

  function toggleChecklistMode() {
    if (isChecklist) {
      setContent(checklistItemsToText(checklistItems));
      setIsChecklist(false);
      return;
    }
    setChecklistItems(textToChecklistItems(content));
    setIsChecklist(true);
  }

  if (typeof document === "undefined") return null;

  const editorContent = isChecklist
    ? serializeChecklistItems(checklistItems)
    : content;
  const hasContent = Boolean(
    title.trim() ||
    (isChecklist
      ? checklistItems.some((item) => item.text.trim())
      : content.trim()) ||
    storedImages.length + pendingImages.length > 0 ||
    storedAttachments.length + pendingAttachments.length > 0,
  );
  const imageItems = [
    ...storedImages.map((image) => ({
      id: image.id,
      src: `/api/journal-images/${image.id}?variant=thumbnail`,
      alt: image.originalName,
    })),
    ...pendingImages.map((image) => ({
      id: image.id,
      src: image.src,
      alt: image.file.name,
    })),
  ];
  const attachmentItems = [
    ...storedAttachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.originalName,
      size: attachment.size,
      href: `/api/journal-attachments/${attachment.id}`,
    })),
    ...pendingAttachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.file.name,
      size: attachment.file.size,
      href: attachment.src,
      progress: uploadProgress[attachment.id] ?? 0,
      uploading: isPending,
    })),
  ];

  return createPortal(
    <div
      ref={overlayRef}
      className="keep-mobile-overlay keep-panel fixed inset-0 z-[100] flex animate-fade-in items-center justify-center overflow-y-auto bg-[#202124]/60 max-sm:overflow-hidden backdrop-blur-[2px] sm:p-5"
      onMouseDown={() => !isPending && onClose()}
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-entry-modal-title"
        className={[
          "keep-mobile-form keep-colored-surface relative my-auto w-full max-w-3xl animate-modal-panel-in border outline-none shadow-[0_18px_60px_rgba(32,33,36,0.35)] transition max-sm:flex max-sm:h-full max-sm:flex-col sm:max-h-[calc(100vh-1.5rem)] sm:overflow-y-auto sm:rounded-2xl",
          isDraggingFiles
            ? "border-[#f9ab00] ring-4 ring-[#fbbc04]/25"
            : "border-black/10",
        ].join(" ")}
        style={{ backgroundColor: color }}
        onMouseDown={(event) => event.stopPropagation()}
        onDragOver={(event) => {
          if (!Array.from(event.dataTransfer.types).includes("Files")) return;
          event.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setIsDraggingFiles(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDraggingFiles(false);
          const files = Array.from(event.dataTransfer.files);
          const images = files.filter((file) => file.type.startsWith("image/"));
          const attachments = files.filter(
            (file) => !file.type.startsWith("image/"),
          );
          if (images.length > 0) addImageFiles(images);
          if (attachments.length > 0) addAttachmentFiles(attachments);
        }}
      >
        <input
          ref={imageInputRef}
          type="file"
          accept={NOTE_IMAGE_ACCEPT}
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) addImageFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <input
          ref={attachmentInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => {
            if (event.target.files) addAttachmentFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <div className="max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain sm:contents">
        <div className="relative z-30 border-b border-black/10 bg-white/35 px-5 py-4 backdrop-blur sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b06000]">
                {t("journal")}
              </p>
              <h2
                id="journal-entry-modal-title"
                className="mt-1 text-xl font-medium text-[#202124]"
              >
                {entry ? t("editJournalEntry") : t("addJournalEntry")}
              </h2>
            </div>
            <button
              type="button"
              aria-label={t("close")}
              className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10"
              onClick={onClose}
              disabled={isPending}
            >
              <X size={21} />
            </button>
          </div>
          <div className="mt-4 max-w-md">
            <JournalDatePicker
              value={entryDate}
              onChange={setEntryDate}
              disabled={isPending}
            />
          </div>
        </div>

        <div className="relative z-0 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <input
            ref={titleInputRef}
            aria-label={t("journalEntryTitle")}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("journalEntryTitle")}
            className="w-full bg-transparent px-1 py-2 text-xl font-medium text-[#202124] outline-none placeholder:text-[#80868b] sm:text-2xl"
          />
          <NoteImageGrid
            images={imageItems}
            onRemove={(id) => {
              if (storedImages.some((image) => image.id === id))
                removeStoredImage(id);
              else removePendingImage(id);
            }}
            className="mt-3 rounded-xl"
          />
          <NoteAttachmentList
            items={attachmentItems}
            onRemove={(id) => {
              if (storedAttachments.some((attachment) => attachment.id === id))
                removeStoredAttachment(id);
              else removePendingAttachment(id);
            }}
            className="mt-3"
          />

          <div className="mt-3 min-h-56 rounded-xl bg-white/20 px-1 py-1">
            {isChecklist ? (
              <ChecklistEditor
                items={checklistItems}
                onChange={setChecklistItems}
                quiet
              />
            ) : (
              <AutoResizeTextarea
                aria-label={t("journalEntryPlaceholder")}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t("journalEntryPlaceholder")}
                className="min-h-56 w-full resize-none bg-transparent px-4 py-3 text-[15px] leading-8 outline-none placeholder:text-[#80868b]"
              />
            )}
          </div>
          <LinkPreviewList content={editorContent} />
          <div className="mt-5 space-y-4">
            <MoodPicker value={mood} onChange={setMood} />
            <ColorPicker value={color} onChange={setColor} />
          </div>
          {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
        </div>

        </div>
        <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 bg-white/65 px-4 py-3 backdrop-blur-md max-sm:shrink-0 max-sm:gap-1 max-sm:px-2 max-sm:pt-1 max-sm:pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={t("addImage")}
              title={t("addImage")}
              className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10 hover:text-[#202124]"
              onClick={() => imageInputRef.current?.click()}
              disabled={isPending}
            >
              <ImageIcon size={19} />
            </button>
            <button
              type="button"
              aria-label={t("addFile")}
              title={t("addFile")}
              className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10 hover:text-[#202124]"
              onClick={() => attachmentInputRef.current?.click()}
              disabled={isPending}
            >
              <Paperclip size={19} />
            </button>
            <button
              type="button"
              aria-label={t("checklist")}
              title={t("checklist")}
              className={[
                "grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10 hover:text-[#202124]",
                isChecklist ? "bg-black/10 text-[#202124]" : "",
              ].join(" ")}
              onClick={toggleChecklistMode}
              disabled={isPending}
            >
              <ListChecks size={19} />
            </button>
            {entry ? (
              <button
                type="button"
                aria-label={t("deleteJournalEntry")}
                title={t("deleteJournalEntry")}
                className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#d93025] hover:bg-[#fce8e6]"
                onClick={remove}
                disabled={isPending}
              >
                <Trash2 size={19} />
              </button>
            ) : null}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg px-4 py-2 text-sm font-medium max-sm:min-h-11 max-sm:px-2 hover:bg-black/10"
              onClick={onClose}
              disabled={isPending}
            >
              {t("close")}
            </button>
            <button
              type="button"
              className="flex min-w-24 max-sm:min-h-11 items-center justify-center gap-2 rounded-lg bg-[#fbbc04] px-5 py-2 text-sm font-medium text-[#202124] shadow-sm hover:bg-[#f9ab00] disabled:opacity-60"
              onClick={save}
              disabled={isPending || !hasContent || !entryDate}
            >
              {isPending ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : null}
              {isPending ? t("saving") : t("save")}
            </button>
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}
