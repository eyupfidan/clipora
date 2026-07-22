"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { ChecklistItem } from "@/lib/notes/note-content";

type ChecklistEditorProps = {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
  quiet?: boolean;
};

type SortableChecklistItemProps = {
  id: string;
  item: ChecklistItem;
  index: number;
  inputRef: (element: HTMLInputElement | null) => void;
  onUpdate: (index: number, item: ChecklistItem) => void;
  onAdd: (index: number) => void;
  onRemove: (index: number) => void;
  quiet?: boolean;
};

function SortableChecklistItem({
  id,
  item,
  index,
  inputRef,
  onUpdate,
  onAdd,
  onRemove,
  quiet,
}: SortableChecklistItemProps) {
  const { t } = useLanguage();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      className={clsx(
        "group relative flex min-h-12 items-center gap-2 px-5",
        !quiet && "border-b border-black/10 last:border-b-0",
        "transition-[background,box-shadow,opacity,transform] duration-200 ease-out",
        isDragging
          ? "z-20 scale-[1.015] bg-white/95 opacity-90 shadow-[0_10px_28px_rgba(60,64,67,0.24)] ring-1 ring-black/10"
          : "z-0 scale-100 bg-transparent opacity-100",
      )}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <button
        type="button"
        aria-label={t("reorderListItem")}
        className="grid h-8 w-8 shrink-0 touch-none cursor-grab select-none place-items-center rounded-full text-[#5f6368] opacity-70 transition hover:bg-black/10 hover:opacity-100 focus-visible:bg-black/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbc04] active:cursor-grabbing active:bg-black/10 md:opacity-35 md:group-hover:opacity-100"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} aria-hidden />
      </button>
      <input
        type="checkbox"
        aria-label={t("toggleListItem")}
        checked={item.checked}
        className="h-4 w-4 shrink-0 accent-[#5f6368]"
        onChange={(event) =>
          onUpdate(index, { ...item, checked: event.target.checked })
        }
      />
      <input
        ref={inputRef}
        value={item.text}
        onChange={(event) =>
          onUpdate(index, { ...item, text: event.target.value })
        }
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onAdd(index);
          }
        }}
        placeholder={t("listItem")}
        className={[
          "min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-[#5f6368]",
          item.checked ? "text-[#5f6368] line-through" : "",
        ].join(" ")}
      />
      <button
        type="button"
        aria-label={t("removeListItem")}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5f6368] opacity-100 hover:bg-black/10 md:opacity-0 md:group-hover:opacity-100"
        onClick={() => onRemove(index)}
      >
        <X size={18} />
      </button>
    </div>
  );
}

export function ChecklistEditor({
  items,
  onChange,
  quiet = false,
}: ChecklistEditorProps) {
  const { t } = useLanguage();
  const [activeId, setActiveId] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const itemIds = items.map((_, index) => `checklist-item-${index}`);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function updateItem(index: number, nextItem: ChecklistItem) {
    onChange(
      items.map((item, itemIndex) => (itemIndex === index ? nextItem : item)),
    );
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

  function finishDrag({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = itemIds.indexOf(String(active.id));
    const newIndex = itemIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    onChange(arrayMove(items, oldIndex, newIndex));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      autoScroll={{ acceleration: 12, threshold: { x: 0.1, y: 0.2 } }}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={finishDrag}
    >
      <div className={clsx("-mx-5 mt-3", !quiet && "border-y border-black/10")}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {items.map((item, index) => (
            <SortableChecklistItem
              key={itemIds[index]}
              id={itemIds[index]}
              item={item}
              index={index}
              inputRef={(element) => {
                inputRefs.current[index] = element;
              }}
              onUpdate={updateItem}
              onAdd={addItem}
              onRemove={removeItem}
              quiet={quiet}
            />
          ))}
        </SortableContext>
        <button
          type="button"
          className="flex min-h-12 w-full items-center gap-5 px-8 text-left text-sm text-[#5f6368] transition hover:bg-black/5"
          onClick={() => addItem()}
        >
          <Plus size={18} />
          <span>{t("listItem")}</span>
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {activeId ? t("reorderListItem") : ""}
      </span>
    </DndContext>
  );
}
