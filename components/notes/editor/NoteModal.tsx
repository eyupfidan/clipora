"use client";

import { useRouter } from "next/navigation";
import { ImageIcon, ListChecks, LoaderCircle, Paperclip, X } from "lucide-react";
import { createPortal } from "react-dom";
import { keepFocusInside } from "@/components/ui/overlay-focus";
import { useMobileOverlay } from "@/components/ui/use-mobile-overlay";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  hardDeleteNote,
  setNoteArchived,
  setNoteDeleted,
  setNotePinned,
  updateNote
} from "@/app/actions/note-actions";
import { NoteAttachmentList } from "@/components/notes/attachments/NoteAttachmentList";
import { useNoteAttachmentDraft, type NoteAttachmentDraftError } from "@/components/notes/attachments/useNoteAttachmentDraft";
import { LinkPreviewList } from "@/components/notes/cards/LinkPreviewList";
import { ColorPicker } from "@/components/notes/controls/ColorPicker";
import { LabelPicker } from "@/components/notes/controls/LabelPicker";
import { NoteToolbar } from "@/components/notes/controls/NoteToolbar";
import { AutoResizeTextarea } from "@/components/notes/editor/AutoResizeTextarea";
import { ChecklistEditor } from "@/components/notes/editor/ChecklistEditor";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import { NoteTimestamp } from "@/components/notes/editor/NoteTimestamp";
import { useNoteImageDraft, type NoteImageDraftError } from "@/components/notes/images/useNoteImageDraft";
import { ShareNoteButton } from "@/components/notes/share/ShareNoteButton";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { ACCEPTED_NOTE_IMAGE_TYPES, NOTE_IMAGE_ACCEPT } from "@/lib/notes/image-constants";
import {
  checklistItemsToText,
  hasChecklistContent,
  parseChecklistItems,
  serializeChecklistItems,
  textToChecklistItems
} from "@/lib/notes/note-content";
import type { LabelSummary, NoteWithLabels } from "@/types/note";

type NoteModalProps = {
  note: NoteWithLabels;
  labels: LabelSummary[];
  onClose: () => void;
};

export function NoteModal({ note, labels, onClose }: NoteModalProps) {
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  useMobileOverlay(overlayRef, panelRef, titleInputRef);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const saveInFlightRef = useRef(false);
  const saveQueuedRef = useRef(false);
  const closeAfterSaveRef = useRef(false);
  const lastSavedDraftRef = useRef<string | null>(null);
  const saveLatestDraftRef = useRef<() => Promise<void>>(async () => {});
  const requestCloseRef = useRef<() => void>(() => {});
  const versionRef = useRef(note.version ?? 0);
  const [conflictVersion, setConflictVersion] = useState<number | null>(null);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [isChecklist, setIsChecklist] = useState(hasChecklistContent(note.content));
  const [checklistItems, setChecklistItems] = useState(() => {
    const parsedItems = parseChecklistItems(note.content);
    return parsedItems.length > 0 ? parsedItems : textToChecklistItems(note.content);
  });
  const [color, setColor] = useState(note.color);
  const [isPinned, setIsPinned] = useState(note.isPinned);
  const [isArchived, setIsArchived] = useState(note.isArchived);
  const [showOnHomepage, setShowOnHomepage] = useState(note.showOnHomepage);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [labelNames, setLabelNames] = useState(note.labels.map((label) => label.name));
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [lastEditedAt, setLastEditedAt] = useState(note.updatedAt);
  const [isActionPending, startTransition] = useTransition();
  const isPending = isSaving || isActionPending;
  const { t } = useLanguage();
  const {
    storedImages,
    pendingImages,
    addFiles,
    removeStoredImage,
    removePendingImage,
    createImageFormData,
    syncSavedImages
  } = useNoteImageDraft(note.images);
  const {
    storedAttachments,
    pendingAttachments,
    uploadProgress,
    addAttachmentFiles: addDraftAttachmentFiles,
    removeStoredAttachment,
    removePendingAttachment,
    startAttachmentUploadProgress,
    resetAttachmentUploadProgress,
    createAttachmentFormData,
    syncSavedAttachments
  } = useNoteAttachmentDraft(note.attachments);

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

  function getAttachmentErrorMessage(attachmentError: NoteAttachmentDraftError) {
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

  function addDroppedFiles(files: FileList | File[]) {
    const droppedFiles = Array.from(files);
    const images = droppedFiles.filter((file) =>
      ACCEPTED_NOTE_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_NOTE_IMAGE_TYPES)[number])
    );
    const attachments = droppedFiles.filter((file) => !images.includes(file));
    const imageError = images.length > 0 ? addFiles(images) : null;
    const attachmentError = attachments.length > 0 ? addDraftAttachmentFiles(attachments) : null;

    if (imageError) {
      setError(getImageErrorMessage(imageError));
      return;
    }
    if (attachmentError) {
      setError(getAttachmentErrorMessage(attachmentError));
      return;
    }
    setError("");
  }

  const editorContent = isChecklist ? serializeChecklistItems(checklistItems) : content;
  const hasContent = Boolean(
    title.trim() ||
    (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim()) ||
    storedImages.length + pendingImages.length > 0 ||
    storedAttachments.length + pendingAttachments.length > 0
  );
  const mediaSignature = [
    ...storedImages.map((image) => `image:${image.originalName}:${image.size}`),
    ...pendingImages.map((image) => `image:${image.file.name}:${image.file.size}`),
    ...storedAttachments.map((attachment) => `file:${attachment.originalName}:${attachment.size}`),
    ...pendingAttachments.map((attachment) => `file:${attachment.file.name}:${attachment.file.size}`)
  ].sort();
  const draftKey = JSON.stringify({
    title,
    content: editorContent,
    color,
    isPinned,
    isArchived,
    showOnHomepage,
    labelNames,
    mediaSignature
  });

  const [initialDraftKey] = useState(draftKey);
  if (lastSavedDraftRef.current === null) lastSavedDraftRef.current = initialDraftKey;

  async function saveLatestDraft() {
    if (!hasContent || draftKey === lastSavedDraftRef.current) {
      if (closeAfterSaveRef.current && !saveInFlightRef.current) onClose();
      return;
    }
    if (saveInFlightRef.current) {
      saveQueuedRef.current = true;
      return;
    }

    const savedPendingImageIds = pendingImages.map((image) => image.id);
    const savedPendingAttachmentIds = pendingAttachments.map((attachment) => attachment.id);
    saveInFlightRef.current = true;
    setIsSaving(true);
    startAttachmentUploadProgress();
    let saved = false;

    try {
      const result = await updateNote(note.id, {
        title,
        content: editorContent,
        color,
        isPinned,
        isArchived,
        isDeleted: note.isDeleted,
        showOnHomepage,
        labelNames,
        imageIds: storedImages.map((image) => image.id),
        attachmentIds: storedAttachments.map((attachment) => attachment.id),
        expectedVersion: versionRef.current
      }, createImageFormData(), createAttachmentFormData());

      if (!result.ok && result.error === "CONFLICT") {
        resetAttachmentUploadProgress();
        closeAfterSaveRef.current = false;
        setConflictVersion(typeof result.currentVersion === "number" ? result.currentVersion : versionRef.current);
      } else if (!result.ok || !result.images || !result.attachments) {
        resetAttachmentUploadProgress();
        setError(result.error ?? t("updateError"));
      } else {
        lastSavedDraftRef.current = draftKey;
        if (typeof result.version === "number") versionRef.current = result.version;
        setConflictVersion(null);
        syncSavedImages(result.images, savedPendingImageIds);
        syncSavedAttachments(result.attachments, savedPendingAttachmentIds);
        setLastEditedAt(result.updatedAt ?? new Date());
        setError("");
        router.refresh();
        saved = true;
      }
    } catch {
      resetAttachmentUploadProgress();
      setError(t("updateError"));
    } finally {
      saveInFlightRef.current = false;
      setIsSaving(false);

      if (saveQueuedRef.current) {
        saveQueuedRef.current = false;
        void saveLatestDraftRef.current();
      } else if (saved && closeAfterSaveRef.current) {
        onClose();
      }
    }
  }
  function requestClose() {
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    if ((!hasContent || draftKey === lastSavedDraftRef.current) && !saveInFlightRef.current) {
      onClose();
      return;
    }
    closeAfterSaveRef.current = true;
    void saveLatestDraftRef.current();
  }

  useEffect(() => {
    saveLatestDraftRef.current = saveLatestDraft;
    requestCloseRef.current = requestClose;
  });

  useEffect(() => {
    if (!hasContent || draftKey === lastSavedDraftRef.current) return;
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      void saveLatestDraftRef.current();
    }, 700);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [draftKey, hasContent]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) requestCloseRef.current();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function toggleChecklistMode() {
    if (isChecklist) {
      setContent(checklistItemsToText(checklistItems));
      setIsChecklist(false);
      return;
    }

    setChecklistItems(textToChecklistItems(content));
    setIsChecklist(true);
  }

  function runAction(action: () => Promise<unknown>, close = true) {
    startTransition(async () => {
      await action();
      router.refresh();
      if (close) onClose();
    });
  }

  if (typeof document === "undefined") return null;

  const imageItems = [
    ...storedImages.map((image) => ({
      id: image.id,
      src: `/api/note-images/${image.id}?variant=thumbnail`,
      alt: image.originalName
    })),
    ...pendingImages.map((image) => ({
      id: image.id,
      src: image.src,
      alt: image.file.name
    }))
  ];
  const attachmentItems = [
    ...storedAttachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.originalName,
      size: attachment.size,
      href: `/api/note-attachments/${attachment.id}`
    })),
    ...pendingAttachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.file.name,
      size: attachment.file.size,
      href: attachment.src,
      progress: uploadProgress[attachment.id] ?? 0,
      uploading: isSaving
    }))
  ];

  return createPortal(
    <div
      ref={overlayRef}
      className="keep-mobile-overlay keep-panel fixed inset-0 z-[100] flex animate-fade-in items-center justify-center overflow-y-auto bg-black/55 max-sm:overflow-hidden sm:p-4"
      onMouseDown={requestClose}
    >
      <div
        className="relative my-auto w-full max-w-2xl max-sm:h-full animate-modal-panel-in"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <section
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t("notes")}
          tabIndex={-1}
          onKeyDown={keepFocusInside}
          className={[
            "keep-mobile-form keep-colored-surface relative w-full border shadow-keep outline-none transition-[border-color,box-shadow] max-sm:flex max-sm:h-full max-sm:flex-col sm:max-h-[calc(100vh-2rem)] sm:overflow-y-auto sm:rounded-lg sm:p-5",
            isDraggingFiles ? "border-[#f9ab00] ring-4 ring-[#fbbc04]/20" : "border-[#dadce0]"
          ].join(" ")}
          style={{ backgroundColor: color }}
          onDragOver={(event) => {
            if (!Array.from(event.dataTransfer.types).includes("Files")) return;
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = "copy";
            setIsDraggingFiles(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsDraggingFiles(false);
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setIsDraggingFiles(false);
            addDroppedFiles(event.dataTransfer.files);
          }}
        >
        <button
          type="button"
          aria-label={t("close")}
          title={t("close")}
          className="absolute right-2 top-2 z-30 flex h-11 w-11 items-center justify-center rounded-full text-[#5f6368] shadow-[0_2px_8px_rgba(60,64,67,0.3)] ring-1 ring-black/10 backdrop-blur transition hover:bg-black/10 active:scale-95 sm:hidden"
          style={{ backgroundColor: color }}
          onClick={requestClose}
          disabled={isActionPending}
        >
          <X size={21} />
        </button>
        {isDraggingFiles ? (
          <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-white/80 backdrop-blur-[2px]">
            <div className="rounded-xl border-2 border-dashed border-[#f9ab00] bg-[#fff8e1] px-8 py-6 text-center text-sm font-medium text-[#8a4b00] shadow-sm">
              {t("dropFiles")}
            </div>
          </div>
        ) : null}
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
        <div className="max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-3 max-sm:pb-3 max-sm:pt-4 sm:contents">
        <div className="flex items-start gap-3 max-sm:pr-12">
          <input
            ref={titleInputRef}
            aria-label={t("title")}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("title")}
            className="min-w-0 flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-[#5f6368]"
          />
          <div>
            <NoteToolbar
              compact
              isPinned={isPinned}
              onPin={() => {
                setIsPinned((value) => !value);
                if (isArchived) setIsArchived(false);
              }}
            />
          </div>
        </div>
        <NoteImageGrid
          images={imageItems}
          onRemove={isSaving ? undefined : (id) => {
            if (storedImages.some((image) => image.id === id)) removeStoredImage(id);
            else removePendingImage(id);
          }}
          className="mt-3 rounded-lg"
        />
        <NoteAttachmentList
          items={attachmentItems}
          onRemove={isSaving ? undefined : (id) => {
            if (storedAttachments.some((attachment) => attachment.id === id)) removeStoredAttachment(id);
            else removePendingAttachment(id);
          }}
          className="mt-3"
        />
        {isChecklist ? (
          <ChecklistEditor items={checklistItems} onChange={setChecklistItems} />
        ) : (
          <AutoResizeTextarea
            aria-label={t("takeNote")}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={t("takeNote")}
            className="mt-3 w-full bg-transparent text-sm leading-6 outline-none placeholder:text-[#5f6368]"
          />
        )}
        <LinkPreviewList content={editorContent} />
        <div className="mt-4 space-y-4">
          <LabelPicker
            availableLabels={labels}
            selectedNames={labelNames}
            onChange={setLabelNames}
            showOnHomepage={showOnHomepage}
            onShowOnHomepageChange={setShowOnHomepage}
          />
          <ColorPicker value={color} onChange={setColor} />
        </div>
        {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
        {conflictVersion !== null ? (
          <div role="alert" className="mt-3 rounded-lg border border-[#fde293] bg-[#fef7e0] px-3 py-2.5 text-sm text-[#7a4f01]">
            <p>{t("noteConflictMessage")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c4043] hover:bg-[#f1f3f4]"
                onClick={() => {
                  if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
                  onClose();
                  router.refresh();
                }}
              >
                {t("noteConflictReload")}
              </button>
              <button
                type="button"
                className="rounded-full bg-[#202124] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3c4043]"
                onClick={() => {
                  versionRef.current = conflictVersion;
                  setConflictVersion(null);
                  void saveLatestDraftRef.current();
                }}
              >
                {t("noteConflictKeepMine")}
              </button>
            </div>
          </div>
        ) : null}
        <div className="mt-3 flex justify-end pr-2">
          <NoteTimestamp
            createdAt={note.createdAt}
            updatedAt={lastEditedAt}
          />
        </div>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3 max-sm:shrink-0 max-sm:gap-x-2 max-sm:gap-y-1 max-sm:border-t max-sm:border-black/10 max-sm:px-3 max-sm:pt-1 max-sm:pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-1 max-sm:flex-wrap">
            <NoteToolbar
              isPinned={isPinned}
              isArchived={isArchived}
              isDeleted={note.isDeleted}
              disabled={isPending}
              onPin={() => runAction(() => setNotePinned(note.id, !note.isPinned), false)}
              onArchive={() => runAction(() => setNoteArchived(note.id, !note.isArchived))}
              onDelete={() => runAction(() => setNoteDeleted(note.id, true))}
              onRestore={() => runAction(() => setNoteDeleted(note.id, false))}
              onHardDelete={() => runAction(() => hardDeleteNote(note.id))}
            />
            <button
              type="button"
              aria-label={t("addImage")}
              title={t("addImage")}
              className="grid h-9 w-9 max-sm:h-11 max-sm:w-11 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
              onClick={() => imageInputRef.current?.click()}
              disabled={isPending}
            >
              <ImageIcon size={18} />
            </button>
            <button
              type="button"
              aria-label={t("addFile")}
              title={t("addFile")}
              className="grid h-9 w-9 max-sm:h-11 max-sm:w-11 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
              onClick={() => attachmentInputRef.current?.click()}
              disabled={isPending}
            >
              <Paperclip size={18} />
            </button>
            <button
              type="button"
              aria-label={t("checklist")}
              title={t("checklist")}
              className={[
                "grid h-9 w-9 max-sm:h-11 max-sm:w-11 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]",
                isChecklist ? "bg-black/10 text-[#202124]" : ""
              ].join(" ")}
              onClick={toggleChecklistMode}
              disabled={isPending}
            >
              <ListChecks size={18} />
            </button>
            {!note.isDeleted ? <ShareNoteButton noteId={note.id} disabled={isActionPending} /> : null}
          </div>
          <div className="flex items-center gap-3">
            {isSaving ? (
              <span className="flex items-center gap-2 text-sm text-[#5f6368]" role="status">
                <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
                {t("saving")}
              </span>
            ) : null}
            <button
              type="button"
              className="rounded px-5 py-2 text-sm font-medium max-sm:min-h-11 hover:bg-black/10"
              onClick={requestClose}
              disabled={isActionPending}
            >
              {t("close")}
            </button>
          </div>
        </div>
        </section>
      </div>
    </div>,
    document.body
  );
}
