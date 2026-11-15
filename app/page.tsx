import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { NotesBoard } from "@/components/notes/board/NotesBoard";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCurrentSession } from "@/lib/auth/current-user";
import { getLabels, getNotes } from "@/lib/notes/queries";
import { createPublicPageMetadata } from "@/lib/seo/site";
import { getLandingStructuredData } from "@/lib/seo/structured-data";
import type { NotesViewMode } from "@/types/note";

type HomePageProps = {
  searchParams?: Promise<{
    q?: string;
    view?: string;
    limit?: string;
  }>;
};

export const metadata: Metadata = createPublicPageMetadata({
  title: "Clipora – Calm, private, and self-hosted notes",
  description: "Capture notes, labels, images, files, and rich daily journal entries in a calm Google Keep-inspired app. Self-host Clipora for free with Docker and PostgreSQL.",
  path: "/",
  keywords: ["note taking app", "daily journal app", "self-hosted notes", "Google Keep alternative", "Docker notes", "private notes", "PostgreSQL notes"]
});

export default async function HomePage({ searchParams }: HomePageProps) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return (
      <>
        <JsonLd data={getLandingStructuredData()} />
        <LandingPage />
      </>
    );
  }

  const params = await searchParams;
  const view: NotesViewMode = params?.view === "list" ? "list" : "grid";
  const [result, labels] = await Promise.all([
    getNotes({ mode: "active", query: params?.q }, params?.limit),
    getLabels()
  ]);

  return (
    <NotesBoard
      notes={result.notes}
      nextLimit={result.nextLimit}
      labels={labels}
      view={view}
      page="active"
      emptyTextKey={params?.q ? "emptySearch" : "emptyNotes"}
      searchQuery={params?.q}
    />
  );
}
