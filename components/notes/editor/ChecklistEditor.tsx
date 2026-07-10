"use client";

import { GripVertical, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { ChecklistItem } from "@/lib/notes/note-content";

type ChecklistEditorProps = {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
};

export function ChecklistEditor({ items, onChange }: ChecklistEditorProps) {
  const { t } = useLanguage();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dragIndexRef = useRef<number | null>(null);

  function updateItem(index: number, nextItem: ChecklistItem) {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? nextItem : item)));
  }

  function addItem(index = items.length - 1) {
    const nextItems = [...items];
    nextItems.splice(index + 1, 0, { checked: false, text: "" });
    onChange(nextItems);
    window.requestAnimationFrame(() => {
      inputRefs.current[index + 1]?.focus();
    });
  }

  function removeItem(index: number) {
    const nextItems = items.filter((_, itemIndex) => itemIndex !== index);
    onChange(nextItems.length > 0 ? nextItems : [{ checked: false, text: "" }]);
  }

  function moveItem(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;

    const nextItems = [...items];
    const [movedItem] = nextItems.splice(fromIndex, 1);
    nextItems.splice(toIndex, 0, movedItem);
    onChange(nextItems);
  }

  function beginDrag(event: React.DragEvent<HTMLButtonElement>, index: number) {
    const row = rowRefs.current[index];
    dragIndexRef.current = index;
    setDraggedIndex(index);
    setDragOverIndex(index);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));

    if (!row) return;

    const ghost = row.cloneNode(true) as HTMLDivElement;
    ghost.style.position = "fixed";
    ghost.style.top = "-1000px";
    ghost.style.left = "-1000px";
    ghost.style.width = `${row.offsetWidth}px`;
    ghost.style.border = "1px solid rgba(95, 99, 104, 0.22)";
    ghost.style.borderRadius = "2px";
    ghost.style.background = "white";
    ghost.style.boxShadow = "0 8px 24px rgba(60, 64, 67, 0.22), 0 1px 6px rgba(60, 64, 67, 0.12)";
    ghost.style.pointerEvents = "none";
    document.body.appendChild(ghost);
    event.dataTransfer.setDragImage(ghost, 24, Math.min(24, row.offsetHeight / 2));

    window.setTimeout(() => {
      ghost.remove();
    }, 0);
  }

  function reorderWhileDragging(event: React.DragEvent<HTMLDivElement>, index: number) {
    event.preventDefault();
    const currentIndex = dragIndexRef.current;
    if (currentIndex === null || currentIndex === index) {
      setDragOverIndex(index);
      return;
    }

    const row = event.currentTarget;
    const midpoint = row.getBoundingClientRect().top + row.offsetHeight / 2;
    const shouldMoveDown = currentIndex < index && event.clientY > midpoint;
    const shouldMoveUp = currentIndex > index && event.clientY < midpoint;

    setDragOverIndex(index);

    if (!shouldMoveDown && !shouldMoveUp) return;

    moveItem(currentIndex, index);
    dragIndexRef.current = index;
    setDraggedIndex(index);
  }

  function endDrag() {
    dragIndexRef.current = null;
    setDraggedIndex(null);
    setDragOverIndex(null);
  }

  return (
    <div className="-mx-5 mt-3 border-y border-black/10">
      {items.map((item, index) => (
        <div
          key={index}
          ref={(element) => {
            rowRefs.current[index] = element;
          }}
          className={[
            "group relative flex min-h-12 items-center gap-2 border-b border-black/10 px-5 transition-[background,box-shadow,opacity,transform] duration-200 ease-out animate-page-in last:border-b-0",
            draggedIndex === index ? "z-10 scale-[0.995] bg-white shadow-[0_2px_8px_rgba(60,64,67,0.16)]" : "scale-100 opacity-100",
            dragOverIndex === index && draggedIndex !== index ? "bg-[#f1f3f4]" : ""
          ].join(" ")}
          onDragOver={(event) => reorderWhileDragging(event, index)}
          onDrop={(event) => {
            event.preventDefault();
            endDrag();
          }}
        >
          <button
            type="button"
            aria-label={t("listItem")}
            className="grid h-8 w-8 shrink-0 cursor-grab place-items-center rounded-full text-[#5f6368] opacity-60 transition hover:bg-black/10 hover:opacity-100 focus-visible:bg-black/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbc04] active:cursor-grabbing active:bg-black/10 md:opacity-35 md:group-hover:opacity-100"
            draggable
            onDragStart={(event) => beginDrag(event, index)}
            onDragEnd={endDrag}
          >
            <GripVertical size={18} aria-hidden />
          </button>
          <input
            type="checkbox"
            aria-label={t("toggleListItem")}
            checked={item.checked}
            className="h-4 w-4 shrink-0 accent-[#5f6368]"
            onChange={(event) => updateItem(index, { ...item, checked: event.target.checked })}
          />
          <input
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            value={item.text}
            onChange={(event) => updateItem(index, { ...item, text: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addItem(index);
              }
            }}
            placeholder={t("listItem")}
            className={[
              "min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-[#5f6368]",
              item.checked ? "text-[#5f6368] line-through" : ""
            ].join(" ")}
          />
          <button
            type="button"
            aria-label={t("removeListItem")}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5f6368] opacity-100 hover:bg-black/10 md:opacity-0 md:group-hover:opacity-100"
            onClick={() => removeItem(index)}
          >
            <X size={18} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="flex min-h-12 w-full items-center gap-5 px-8 text-left text-sm text-[#5f6368] hover:bg-black/5"
        onClick={() => addItem()}
      >
        <Plus size={18} />
        <span>{t("listItem")}</span>
      </button>
    </div>
  );
}
