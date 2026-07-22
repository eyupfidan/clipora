"use client";

import { clsx } from "clsx";
import type { NotesViewMode } from "@/types/note";

type MasonryGridProps = {
  view: NotesViewMode;
  children: React.ReactNode;
};

export function MasonryGrid({ view, children }: MasonryGridProps) {
  if (view === "list") {
    return (
      <div
        key={view}
        className="animate-note-view-in mx-auto grid w-full max-w-2xl min-w-0 gap-4"
      >
        {children}
      </div>
    );
  }

  return (
    <div
      key={view}
      className={clsx(
        "masonry-grid animate-note-view-in mx-auto max-w-[820px]",
        "columns-2 xl:columns-3",
      )}
    >
      {children}
    </div>
  );
}
