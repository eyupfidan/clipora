"use client";

import { useRouter } from "next/navigation";
import { ImageIcon, ListChecks, LoaderCircle, Paperclip } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createNote } from "@/app/actions/note-actions";
import { NoteAttachmentList } from "@/components/notes/attachments/NoteAttachmentList";
import { useNoteAttachmentDraft, type NoteAttachmentDraftError } from "@/components/notes/attachments/useNoteAttachmentDraft";
import { ColorPicker } from "@/components/notes/controls/ColorPicker";
import { LabelPicker } from "@/components/notes/controls/LabelPicker";
import { NoteToolbar } from "@/components/notes/controls/NoteToolbar";
import { AutoResizeTextarea } from "@/components/notes/editor/AutoResizeTextarea";
import { ChecklistEditor } from "@/components/notes/editor/ChecklistEditor";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import { useNoteImageDraft, type NoteImageDraftError } from "@/components/notes/images/useNoteImageDraft";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { NOTE_IMAGE_ACCEPT } from "@/lib/notes/image-constants";
import { DEFAULT_NOTE_COLOR } from "@/lib/notes/colors";
import {
  checklistItemsToText,
  serializeChecklistItems,
  textToChecklistItems
} from "@/lib/notes/note-content";
import type { LabelSummary } from "@/types/note";

type NoteEditorProps = {
  labels: LabelSummary[];
};

export function NoteEditor({ labels }: NoteEditorProps) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isChecklist, setIsChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState([{ checked: false, text: "" }]);
  const [color, setColor] = useState<string>(DEFAULT_NOTE_COLOR);
  const [isPinned, setIsPinned] = useState(false);
  const [showOnHomepage, setShowOnHomepage] = useState(true);
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [labelNames, setLabelNames] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const { t } = useLanguage();
  const {
    storedImages,
    pendingImages,
    addFiles,
    removePendingImage,
    resetImages,
    createImageFormData
  } = useNoteImageDraft();
  const {
    storedAttachments,
    pendingAttachments,
    uploadProgress,
    addAttachmentFiles: addDraftAttachmentFiles,
    removePendingAttachment,
    resetAttachments,
    startAttachmentUploadProgress,
    completeAttachmentUploadProgress,
    resetAttachmentUploadProgress,
    createAttachmentFormData
  } = useNoteAttachmentDraft();

  const getImageErrorMessage = useCallback((imageError: NoteImageDraftError) => {
    if (imageError === "count") return t("imageLimit");
    if (imageError === "size") return t("imageTooLarge");
    return t("unsupportedImage");
  }, [t]);

  const addImageFiles = useCallback((files: FileList | File[]) => {
    const imageError = addFiles(files);
    if (imageError) {
      setError(getImageErrorMessage(imageError));
      return;
    }
    setError("");
    setExpanded(true);
  }, [addFiles, getImageErrorMessage]);

  const getAttachmentErrorMessage = useCallback((attachmentError: NoteAttachmentDraftError) => {
    if (attachmentError === "count") return t("fileLimit");
    if (attachmentError === "size") return t("fileTooLarge");
    return t("unsupportedFile");
  }, [t]);

  const addAttachmentFiles = useCallback((files: FileList | File[]) => {
    const attachmentError = addDraftAttachmentFiles(files);
    if (attachmentError) {
      setError(getAttachmentErrorMessage(attachmentError));
      return;
    }
    setError("");
    setExpanded(true);
  }, [addDraftAttachmentFiles, getAttachmentErrorMessage]);

  const reset = useCallback(() => {
    setTitle("");
    setContent("");
    setIsChecklist(false);
    setChecklistItems([{ checked: false, text: "" }]);
    setColor(DEFAULT_NOTE_COLOR);
    setIsPinned(false);
    setShowOnHomepage(true);
    resetImages();
    resetAttachments();
    setLabelNames([]);
    setError("");
  }, [resetAttachments, resetImages]);

  const closeEditor = useCallback(() => {
    if (!expanded || isClosing) return;

    setError("");
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      reset();
      setExpanded(false);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 180);
  }, [expanded, isClosing, reset]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function handleWindowDragOver(event: DragEvent) {
      if (!Array.from(event.dataTransfer?.types ?? []).includes("Files")) return;
      event.preventDefault();
      setIsDraggingImages(true);
    }

    function handleWindowDragEnd() {
      setIsDraggingImages(false);
    }

    function handleWindowDrop(event: DragEvent) {
      if (event.defaultPrevented || !event.dataTransfer?.files.length) return;
      event.preventDefault();
      setIsDraggingImages(false);
      const files = Array.from(event.dataTransfer.files);
      const images = files.filter((file) => file.type.startsWith("image/"));
      const attachments = files.filter((file) => !file.type.startsWith("image/"));
      if (images.length > 0) addImageFiles(images);
      if (attachments.length > 0) addAttachmentFiles(attachments);
    }

    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("dragleave", handleWindowDragEnd);
    window.addEventListener("drop", handleWindowDrop);
    return () => {
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("dragleave", handleWindowDragEnd);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, [addAttachmentFiles, addImageFiles]);

  useEffect(() => {
    if (!expanded) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        closeEditor();
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [closeEditor, expanded, isPending]);

  function openEditor() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setExpanded(true);
  }

  function saveAndCollapse() {
    const nextContent = isChecklist ? serializeChecklistItems(checklistItems) : content;
    const hasContent =
      title.trim() ||
      (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim()) ||
      pendingImages.length > 0 ||
      pendingAttachments.length > 0;

    if (!hasContent) {
      setError("");
      return;
    }

    startAttachmentUploadProgress();
    startTransition(async () => {
      try {
        const result = await createNote(
          { title, content: nextContent, color, isPinned, showOnHomepage, labelNames },
          createImageFormData(),
          createAttachmentFormData()
        );
        if (!result.ok) {
          resetAttachmentUploadProgress();
          setError(result.error ?? t("saveError"));
          return;
        }
        completeAttachmentUploadProgress();
        if (pendingAttachments.length > 0) await new Promise((resolve) => window.setTimeout(resolve, 220));
        router.refresh();
        closeEditor();
      } catch {
        resetAttachmentUploadProgress();
        setError(t("saveError"));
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

  const hasContent =
    title.trim() ||
    (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim()) ||
    storedImages.length + pendingImages.length > 0 ||
    storedAttachments.length + pendingAttachments.length > 0;

  const imageItems = pendingImages.map((image) => ({
    id: image.id,
    src: image.src,
    alt: image.file.name
  }));
  const attachmentItems = pendingAttachments.map((attachment) => ({
    id: attachment.id,
    name: attachment.file.name,
    size: attachment.file.size,
    href: attachment.src,
    progress: uploadProgress[attachment.id] ?? 0,
    uploading: isPending
  }));

  return (
    <div
      ref={wrapperRef}
      className={[
        "keep-colored-surface mx-auto mb-8 max-w-2xl rounded-lg border bg-white shadow-keep transition-[background-color,border-color,box-shadow,transform] duration-200",
        isDraggingImages ? "border-[#f9ab00] ring-4 ring-[#fbbc04]/20" : "border-[#e0e0e0]"
      ].join(" ")}
      style={{ backgroundColor: color }}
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
      {!expanded ? (
        <div key="collapsed-editor" className="flex animate-note-editor-in items-center px-1">
          <button
            type="button"
            className="min-w-0 flex-1 px-3 py-3 text-left text-[#5f6368]"
            onClick={openEditor}
          >
            {isDraggingImages ? t("dropFiles") : t("takeNote")}
          </button>
          <button
            type="button"
            aria-label={t("checklist")}
            title={t("checklist")}
            className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10"
            onClick={() => {
              setIsChecklist(true);
              openEditor();
            }}
          >
            <ListChecks size={20} />
          </button>
          <button
            type="button"
            aria-label={t("addImage")}
            title={t("addImage")}
            className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10"
            onClick={() => imageInputRef.current?.click()}
          >
            <ImageIcon size={20} />
          </button>
          <button
            type="button"
            aria-label={t("addFile")}
            title={t("addFile")}
            className="grid h-10 w-10 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10"
            onClick={() => attachmentInputRef.current?.click()}
          >
            <Paperclip size={20} />
          </button>
        </div>
      ) : (
        <div
          key="expanded-editor"
          className={["keep-mobile-form space-y-2 p-4 max-sm:p-3", isClosing ? "animate-note-editor-out" : "animate-note-editor-in"].join(" ")}
        >
          <div className="flex items-start gap-2">
            <input
              aria-label={t("title")}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("title")}
              className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-[#5f6368]"
              autoFocus
            />
            <NoteToolbar isPinned={isPinned} onPin={() => setIsPinned((value) => !value)} compact />
          </div>
          <NoteImageGrid images={imageItems} onRemove={removePendingImage} className="rounded-lg" />
          <NoteAttachmentList items={attachmentItems} onRemove={removePendingAttachment} />
          {isChecklist ? (
            <ChecklistEditor items={checklistItems} onChange={setChecklistItems} />
          ) : (
            <AutoResizeTextarea
              aria-label={t("takeNote")}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t("takeNote")}
              className="w-full bg-transparent text-sm leading-6 outline-none placeholder:text-[#5f6368]"
            />
          )}
          <LabelPicker
            availableLabels={labels}
            selectedNames={labelNames}
            onChange={setLabelNames}
            showOnHomepage={showOnHomepage}
            onShowOnHomepageChange={setShowOnHomepage}
          />
          <ColorPicker value={color} onChange={setColor} />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="max-sm:hidden" />
            <div className="flex items-center gap-1 max-sm:w-full max-sm:flex-wrap">
              <button
                type="button"
                aria-label={t("addImage")}
                title={t("addImage")}
                className="grid h-9 w-9 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
                onClick={() => imageInputRef.current?.click()}
                disabled={isPending}
              >
                <ImageIcon size={18} />
              </button>
              <button
                type="button"
                aria-label={t("addFile")}
                title={t("addFile")}
                className="grid h-9 w-9 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]"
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
                  "grid h-9 w-9 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]",
                  isChecklist ? "bg-black/10 text-[#202124]" : ""
                ].join(" ")}
                onClick={toggleChecklistMode}
                disabled={isPending}
              >
                <ListChecks size={18} />
              </button>
              <button
                type="button"
                className="rounded px-5 py-2 max-sm:ml-auto max-sm:min-h-11 max-sm:px-2 text-sm font-medium hover:bg-black/10"
                onClick={closeEditor}
                disabled={isPending}
              >
                {t("close")}
              </button>
              <button
                type="button"
                className="flex min-w-[92px] max-sm:min-h-11 max-sm:min-w-0 max-sm:px-3 items-center justify-center gap-2 rounded bg-[#fbbc04] px-5 py-2 text-sm font-medium text-[#202124] hover:bg-[#f9ab00] disabled:opacity-60"
                onClick={saveAndCollapse}
                disabled={isPending || !hasContent}
              >
                {isPending ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
                {isPending ? t("saving") : t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
