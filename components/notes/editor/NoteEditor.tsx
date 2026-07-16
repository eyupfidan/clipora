"use client";

import { useRouter } from "next/navigation";
import { ListChecks } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createNote } from "@/app/actions/note-actions";
import { ColorPicker } from "@/components/notes/controls/ColorPicker";
import { LabelPicker } from "@/components/notes/controls/LabelPicker";
import { NoteToolbar } from "@/components/notes/controls/NoteToolbar";
import { AutoResizeTextarea } from "@/components/notes/editor/AutoResizeTextarea";
import { ChecklistEditor } from "@/components/notes/editor/ChecklistEditor";
import { useLanguage } from "@/components/providers/LanguageProvider";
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
  const closeTimerRef = useRef<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isChecklist, setIsChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState([{ checked: false, text: "" }]);
  const [color, setColor] = useState<string>(DEFAULT_NOTE_COLOR);
  const [isPinned, setIsPinned] = useState(false);
  const [labelNames, setLabelNames] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const { t } = useLanguage();

  function reset() {
    setTitle("");
    setContent("");
    setIsChecklist(false);
    setChecklistItems([{ checked: false, text: "" }]);
    setColor(DEFAULT_NOTE_COLOR);
    setIsPinned(false);
    setLabelNames([]);
    setError("");
  }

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
  }, [expanded, isClosing]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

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
    const hasContent = title.trim() || (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim());

    if (!hasContent) {
      setError("");
      return;
    }

    startTransition(async () => {
      const result = await createNote({ title, content: nextContent, color, isPinned, labelNames });
      if (!result.ok) {
        setError(result.error ?? t("saveError"));
        return;
      }
      router.refresh();
      closeEditor();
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

  const hasContent = title.trim() || (isChecklist ? checklistItems.some((item) => item.text.trim()) : content.trim());

  return (
    <div
      ref={wrapperRef}
      className="mx-auto mb-8 max-w-2xl rounded-lg border border-[#e0e0e0] bg-white shadow-keep transition-[background-color,box-shadow,transform] duration-200"
      style={{ backgroundColor: color }}
    >
      {!expanded ? (
        <button
          type="button"
          className="block w-full animate-note-editor-in px-4 py-3 text-left text-[#5f6368]"
          onClick={openEditor}
        >
          {t("takeNote")}
        </button>
      ) : (
        <div className={["space-y-2 p-4", isClosing ? "animate-note-editor-out" : "animate-note-editor-in"].join(" ")}>
          <div className="flex items-start gap-2">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("title")}
              className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-[#5f6368]"
              autoFocus
            />
            <NoteToolbar isPinned={isPinned} onPin={() => setIsPinned((value) => !value)} compact />
          </div>
          {isChecklist ? (
            <ChecklistEditor items={checklistItems} onChange={setChecklistItems} />
          ) : (
            <AutoResizeTextarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t("takeNote")}
              className="w-full bg-transparent text-sm leading-6 outline-none placeholder:text-[#5f6368]"
            />
          )}
          <LabelPicker availableLabels={labels} selectedNames={labelNames} onChange={setLabelNames} />
          <ColorPicker value={color} onChange={setColor} />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#5f6368]">{isPending ? t("saving") : ""}</span>
            <div className="flex items-center gap-1">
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
              <button
                type="button"
                className="rounded px-5 py-2 text-sm font-medium hover:bg-black/10"
                onClick={closeEditor}
                disabled={isPending}
              >
                {t("close")}
              </button>
              <button
                type="button"
                className="rounded bg-[#fbbc04] px-5 py-2 text-sm font-medium text-[#202124] hover:bg-[#f9ab00] disabled:opacity-60"
                onClick={saveAndCollapse}
                disabled={isPending || !hasContent}
              >
                {t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
