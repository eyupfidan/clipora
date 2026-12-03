"use client";

import { createContext, useContext } from "react";

export type NoteSelection = {
  selectedIds: ReadonlySet<string>;
  isSelecting: boolean;
  toggle: (id: string, extendRange: boolean) => void;
};

export const NoteSelectionContext = createContext<NoteSelection | null>(null);

export function useNoteSelection() {
  return useContext(NoteSelectionContext);
}
