import { NotesBoard } from "@/components/notes/board/NotesBoard";
import { getLabels, getNotes } from "@/lib/notes/queries";
import type { NotesViewMode } from "@/types/note";

type LabelPageProps = {
  params: Promise<{
    label: string;
  }>;
  searchParams?: Promise<{
    q?: string;
    view?: string;
    limit?: string;
  }>;
};

export default async function LabelPage({ params, searchParams }: LabelPageProps) {
  const routeParams = await params;
  const queryParams = await searchParams;
  const label = decodeURIComponent(routeParams.label);
  const view: NotesViewMode = queryParams?.view === "list" ? "list" : "grid";
  const [result, labels] = await Promise.all([
    getNotes({ mode: "label", label, query: queryParams?.q }, queryParams?.limit),
    getLabels()
  ]);

  return (
    <NotesBoard
      notes={result.notes}
      nextLimit={result.nextLimit}
      label={label}
      labels={labels}
      view={view}
      page="label"
      heading={label}
      emptyTextKey={queryParams?.q ? "emptyLabelSearch" : "emptyLabel"}
      searchQuery={queryParams?.q}
    />
  );
}
