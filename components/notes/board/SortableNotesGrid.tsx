"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef, useState } from "react";
import { reorderNotes } from "@/app/actions/note-actions";
import { useNoteSelection } from "@/components/notes/board/NoteSelectionContext";
import { NoteCard } from "@/components/notes/cards/NoteCard";
import { MasonryGrid } from "@/components/ui/MasonryGrid";
import type { NotesViewMode, NoteCardSummary, NotesScope } from "@/types/note";

type SortableNotesGridProps = {
  id: string;
  notes: NoteCardSummary[];
  view: NotesViewMode;
  scope: NotesScope;
  pinned?: boolean;
  onOpen: (note: NoteCardSummary) => void;
  searchQuery?: string;
};

function SortableNote({
  note,
  view,
  onOpen,
  searchQuery,
}: {
  note: NoteCardSummary;
  view: NotesViewMode;
  onOpen: (note: NoteCardSummary) => void;
  searchQuery?: string;
}) {
  const selection = useNoteSelection();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: note.id, disabled: selection?.isSelecting ?? false });

  const dragTransform = transform
    ? {
        ...transform,
        scaleX: 1,
        scaleY: 1,
      }
    : null;

  return (
    <div
      ref={setNodeRef}
      style={{
        position: "relative",
        zIndex: isDragging ? 30 : undefined,
        transform: CSS.Transform.toString(dragTransform),
        transition: isDragging ? undefined : transition,
      }}
      className={[
        "min-w-0 max-w-full rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#1a73e8] focus-visible:ring-offset-2",
        isDragging ? "cursor-grabbing" : "cursor-grab",
      ].join(" ")}
      {...attributes}
      {...listeners}
    >
      <NoteCard
        note={note}
        view={view}
        onOpen={onOpen}
        isDragging={isDragging}
        searchQuery={searchQuery}
      />
    </div>
  );
}

export function SortableNotesGrid({
  id,
  notes,
  view,
  scope,
  pinned,
  onOpen,
  searchQuery,
}: SortableNotesGridProps) {
  const incomingIds = notes.map((note) => note.id);
  const incomingMembership = [...incomingIds].sort().join(":");
  const [orderedIds, setOrderedIds] = useState(incomingIds);
  const [knownMembership, setKnownMembership] = useState(incomingMembership);
  const saveQueue = useRef(Promise.resolve());
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 7 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 7 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (incomingMembership !== knownMembership) {
    setKnownMembership(incomingMembership);
    setOrderedIds(incomingIds);
  }

  const notesById = new Map(notes.map((note) => [note.id, note]));
  const orderedNotes = orderedIds
    .map((id) => notesById.get(id))
    .filter((note): note is NoteCardSummary => Boolean(note));

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;

    const oldIndex = orderedIds.indexOf(String(active.id));
    const newIndex = orderedIds.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    const nextIds = arrayMove(orderedIds, oldIndex, newIndex);
    setOrderedIds(nextIds);

    saveQueue.current = saveQueue.current.then(async () => {
      try {
        const result = await reorderNotes(nextIds, scope, pinned);
        if (!result.ok) setOrderedIds(incomingIds);
      } catch {
        setOrderedIds(incomingIds);
      }
    });
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={orderedIds} strategy={rectSortingStrategy}>
        <MasonryGrid view={view}>
          {orderedNotes.map((note) => (
            <SortableNote
              key={note.id}
              note={note}
              view={view}
              onOpen={onOpen}
              searchQuery={searchQuery}
            />
          ))}
        </MasonryGrid>
      </SortableContext>
    </DndContext>
  );
}
