import { NotesBoard } from "@/components/notes/board/NotesBoard";
import { getLabels, getNotes } from "@/lib/notes/queries";
import type { NotesViewMode } from "@/types/note";

type TrashPageProps = {
  searchParams?: Promise<{
    q?: string;
    view?: string;
    limit?: string;
  }>;
};

export default async function TrashPage({ searchParams }: TrashPageProps) {
  const params = await searchParams;
  const view: NotesViewMode = params?.view === "list" ? "list" : "grid";
  const [result, labels] = await Promise.all([
    getNotes({ mode: "trash", query: params?.q }, params?.limit),
    getLabels()
  ]);

  return (
    <NotesBoard
      notes={result.notes}
      nextLimit={result.nextLimit}
      labels={labels}
      view={view}
      page="trash"
      headingKey="trash"
      emptyTextKey={params?.q ? "emptyTrashSearch" : "emptyTrash"}
      searchQuery={params?.q}
    />
  );
}
