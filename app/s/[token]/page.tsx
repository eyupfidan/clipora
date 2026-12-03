import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedNoteView } from "@/components/notes/share/SharedNoteView";
import { getSharedNote } from "@/lib/notes/share";

export const dynamic = "force-dynamic";

type SharedNotePageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: SharedNotePageProps): Promise<Metadata> {
  const note = await getSharedNote((await params).token);
  return {
    title: note?.title || "Shared note",
    robots: { index: false, follow: false },
    referrer: "no-referrer"
  };
}

export default async function SharedNotePage({ params }: SharedNotePageProps) {
  const { token } = await params;
  const note = await getSharedNote(token);
  if (!note) notFound();

  return (
    <SharedNoteView
      token={token}
      note={{
        title: note.title,
        content: note.content,
        color: note.color,
        updatedAt: note.updatedAt.toISOString(),
        images: note.images,
        attachments: note.attachments
      }}
    />
  );
}
