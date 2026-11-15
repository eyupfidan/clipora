import { NotesBoard } from "@/components/notes/board/NotesBoard";
import { getLabels, getNotes } from "@/lib/notes/queries";
import type { NotesViewMode } from "@/types/note";

type ArchivePageProps = {
  searchParams?: Promise<{
    q?: string;
    view?: string;
    limit?: string;
  }>;
};

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const params = await searchParams;
  const view: NotesViewMode = params?.view === "list" ? "list" : "grid";
  const [result, labels] = await Promise.all([
    getNotes({ mode: "archive", query: params?.q }, params?.limit),
    getLabels()
  ]);

  return (
    <NotesBoard
      notes={result.notes}
      nextLimit={result.nextLimit}
      labels={labels}
      view={view}
      page="archive"
      headingKey="archive"
      emptyTextKey={params?.q ? "emptyArchiveSearch" : "emptyArchive"}
      searchQuery={params?.q}
    />
  );
}
