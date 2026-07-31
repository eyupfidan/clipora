"use client";

import { useRouter } from "next/navigation";
import { ImageIcon, ListChecks, LoaderCircle, Paperclip, X } from "lucide-react";
import { createPortal } from "react-dom";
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
import { useNoteImageDraft, type NoteImageDraftError } from "@/components/notes/images/useNoteImageDraft";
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
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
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
  const [isPending, startTransition] = useTransition();
  const { t } = useLanguage();
  const {
    storedImages,
    pendingImages,
    addFiles,
    removeStoredImage,
    removePendingImage,
    createImageFormData
  } = useNoteImageDraft(note.images);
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
    createAttachmentFormData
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

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  function saveAndClose() {
    const nextContent = isChecklist ? serializeChecklistItems(checklistItems) : content;

    startAttachmentUploadProgress();
    startTransition(async () => {
      try {
        const result = await updateNote(note.id, {
          title,
          content: nextContent,
          color,
          isPinned,
          isArchived,
          isDeleted: note.isDeleted,
          showOnHomepage,
          labelNames,
          imageIds: storedImages.map((image) => image.id),
          attachmentIds: storedAttachments.map((attachment) => attachment.id)
        }, createImageFormData(), createAttachmentFormData());

        if (!result.ok) {
          resetAttachmentUploadProgress();
          setError(result.error ?? t("updateError"));
          return;
        }
        completeAttachmentUploadProgress();
        if (pendingAttachments.length > 0) await new Promise((resolve) => window.setTimeout(resolve, 220));
        router.refresh();
        onClose();
      } catch {
        resetAttachmentUploadProgress();
        setError(t("updateError"));
      }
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

  function runAction(action: () => Promise<unknown>, close = true) {
    startTransition(async () => {
      await action();
      router.refresh();
      if (close) onClose();
    });
  }

  if (typeof document === "undefined") return null;

  const editorContent = isChecklist ? serializeChecklistItems(checklistItems) : content;
  const hasContent =
    title.trim() ||
    (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim()) ||
    storedImages.length + pendingImages.length > 0 ||
    storedAttachments.length + pendingAttachments.length > 0;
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
      uploading: isPending
    }))
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex animate-fade-in items-center justify-center overflow-y-auto bg-black/55 p-5 sm:p-4"
      onMouseDown={onClose}
    >
      <div
        className="relative my-auto w-full max-w-2xl animate-modal-panel-in"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label={t("close")}
          title={t("close")}
          className="absolute -right-5 -top-5 z-30 flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] shadow-[0_2px_8px_rgba(60,64,67,0.3)] ring-1 ring-black/10 backdrop-blur transition hover:bg-black/10 active:scale-95 sm:hidden"
          style={{ backgroundColor: color }}
          onClick={onClose}
          disabled={isPending}
        >
          <X size={21} />
        </button>
        <section
          className={[
            "relative max-h-[calc(100vh-2.5rem)] w-full overflow-y-auto rounded-lg border p-5 shadow-keep transition-[border-color,box-shadow] sm:max-h-[calc(100vh-2rem)]",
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
        <div className="flex items-start gap-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("title")}
            className="min-w-0 flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-[#5f6368]"
            autoFocus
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
          onRemove={(id) => {
            if (storedImages.some((image) => image.id === id)) removeStoredImage(id);
            else removePendingImage(id);
          }}
          className="mt-3 rounded-lg"
        />
        <NoteAttachmentList
          items={attachmentItems}
          onRemove={(id) => {
            if (storedAttachments.some((attachment) => attachment.id === id)) removeStoredAttachment(id);
            else removePendingAttachment(id);
          }}
          className="mt-3"
        />
        {isChecklist ? (
          <ChecklistEditor items={checklistItems} onChange={setChecklistItems} />
        ) : (
          <AutoResizeTextarea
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
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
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
              className="grid h-9 w-9 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
              onClick={() => imageInputRef.current?.click()}
              disabled={isPending}
            >
              <ImageIcon size={18} />
            </button>
            <button
              type="button"
              aria-label={t("addFile")}
              title={t("addFile")}
              className="grid h-9 w-9 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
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
                "grid h-9 w-9 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]",
                isChecklist ? "bg-black/10 text-[#202124]" : ""
              ].join(" ")}
              onClick={toggleChecklistMode}
              disabled={isPending}
            >
              <ListChecks size={18} />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded px-5 py-2 text-sm font-medium hover:bg-black/10"
              onClick={onClose}
              disabled={isPending}
            >
              {t("close")}
            </button>
            <button
              type="button"
              className="flex min-w-[92px] items-center justify-center gap-2 rounded bg-[#fbbc04] px-5 py-2 text-sm font-medium text-[#202124] hover:bg-[#f9ab00] disabled:opacity-60"
              onClick={saveAndClose}
              disabled={isPending || !hasContent}
            >
              {isPending ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
              {isPending ? t("saving") : t("save")}
            </button>
          </div>
        </div>
        </section>
      </div>
    </div>,
    document.body
  );
}
