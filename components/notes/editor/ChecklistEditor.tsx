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
import { ChevronDown, ChevronRight, GripVertical, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { ChecklistItem } from "@/lib/notes/note-content";
import { groupChecklistItems } from "@/lib/notes/note-content";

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
        "group relative flex min-h-12 items-center gap-2 px-5 max-sm:gap-1 max-sm:px-0",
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
        className="grid h-8 w-8 max-sm:h-11 max-sm:w-11 shrink-0 touch-none cursor-grab select-none place-items-center rounded-full text-[#5f6368] opacity-70 transition hover:bg-black/10 hover:opacity-100 focus-visible:bg-black/10 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbc04] active:cursor-grabbing active:bg-black/10 md:opacity-35 md:group-hover:opacity-100"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} aria-hidden />
      </button>
      <input
        type="checkbox"
        aria-label={t("toggleListItem")}
        checked={item.checked}
        className="h-4 w-4 max-sm:h-6 max-sm:w-6 shrink-0 accent-[#5f6368]"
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
        aria-label={t("listItem")}
        placeholder={t("listItem")}
        className={[
          "min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-[#5f6368]",
          item.checked ? "text-[#5f6368] line-through" : "",
        ].join(" ")}
      />
      <button
        type="button"
        aria-label={t("removeListItem")}
        className="grid h-8 w-8 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] opacity-100 hover:bg-black/10 md:opacity-0 md:group-hover:opacity-100"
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
  const [showCompleted, setShowCompleted] = useState(true);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const itemIds = items.map((_, index) => `checklist-item-${index}`);
  const activeEntries = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !item.checked);
  const completedEntries = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.checked);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function updateItem(index: number, nextItem: ChecklistItem) {
    const nextItems = items.map((item, itemIndex) =>
      itemIndex === index ? nextItem : item,
    );
    onChange(
      nextItem.checked !== items[index]?.checked
        ? groupChecklistItems(nextItems)
        : nextItems,
    );
  }

  function addItem() {
    const nextItems = [...items];
    const insertIndex = nextItems.findIndex((item) => item.checked);
    const nextIndex = insertIndex < 0 ? nextItems.length : insertIndex;
    nextItems.splice(nextIndex, 0, { checked: false, text: "" });
    onChange(nextItems);
    window.requestAnimationFrame(() => {
      inputRefs.current[nextIndex]?.focus();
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
    if (items[oldIndex]?.checked !== items[newIndex]?.checked) return;

    const activeItems = items.filter((item) => !item.checked);
    const completedItems = items.filter((item) => item.checked);
    const targetItems = items[oldIndex].checked ? completedItems : activeItems;
    const oldGroupIndex = items
      .slice(0, oldIndex)
      .filter((item) => item.checked === items[oldIndex].checked).length;
    const newGroupIndex = items
      .slice(0, newIndex)
      .filter((item) => item.checked === items[newIndex].checked).length;
    const reorderedItems = arrayMove(
      targetItems,
      oldGroupIndex,
      newGroupIndex,
    );

    onChange(
      items[oldIndex].checked
        ? [...activeItems, ...reorderedItems]
        : [...reorderedItems, ...completedItems],
    );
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
        <SortableContext
          items={activeEntries.map(({ index }) => itemIds[index])}
          strategy={verticalListSortingStrategy}
        >
          {activeEntries.map(({ item, index }) => (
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
          onClick={addItem}
        >
          <Plus size={18} />
          <span>{t("listItem")}</span>
        </button>
        {completedEntries.length > 0 ? (
          <div className="border-t border-black/10">
            <button
              type="button"
              aria-expanded={showCompleted}
              className="flex min-h-11 w-full items-center gap-2 px-7 text-left text-sm text-[#3c4043] transition hover:bg-black/5"
              onClick={() => setShowCompleted((visible) => !visible)}
            >
              {showCompleted ? (
                <ChevronDown size={16} />
              ) : (
                <ChevronRight size={16} />
              )}
              <span>
                {t("completedItems").replace(
                  "{count}",
                  String(completedEntries.length),
                )}
              </span>
            </button>
            {showCompleted ? (
              <SortableContext
                items={completedEntries.map(({ index }) => itemIds[index])}
                strategy={verticalListSortingStrategy}
              >
                {completedEntries.map(({ item, index }) => (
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
            ) : null}
          </div>
        ) : null}
      </div>
      <span className="sr-only" aria-live="polite">
        {activeId ? t("reorderListItem") : ""}
      </span>
    </DndContext>
  );
}
