"use client";

import Link from "next/link";
import { NoteAttachmentList } from "@/components/notes/attachments/NoteAttachmentList";
import { NoteContentPreview } from "@/components/notes/cards/NoteContentPreview";
import { NoteImageGrid } from "@/components/notes/images/NoteImageGrid";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { BrandMark } from "@/components/ui/Brand";

type SharedNoteViewProps = {
  token: string;
  note: {
    title: string;
    content: string;
    color: string;
    updatedAt: string;
    images: { id: string; originalName: string }[];
    attachments: { id: string; originalName: string; size: number }[];
  };
};

export function SharedNoteView({ token, note }: SharedNoteViewProps) {
  const { t, language } = useLanguage();
  const updated = new Date(note.updatedAt).toLocaleString(language, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-8 sm:py-12">
      <article
        className="keep-colored-surface overflow-hidden rounded-xl border border-[#dadce0] shadow-sm"
        style={{ backgroundColor: note.color }}
      >
        <NoteImageGrid
          images={note.images.map((image) => ({
            id: image.id,
            src: `/api/share/${token}/images/${image.id}`,
            alt: image.originalName
          }))}
        />
        <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
          {note.title ? (
            <h1 className="whitespace-pre-wrap break-words text-2xl font-normal text-[#202124] [overflow-wrap:anywhere]">
              {note.title}
            </h1>
          ) : null}
          <div className="mt-3 text-[#3c4043]">
            <NoteContentPreview content={note.content} disabled />
          </div>
        </div>
        <NoteAttachmentList
          className="px-5 pb-5 sm:px-7"
          items={note.attachments.map((attachment) => ({
            id: attachment.id,
            name: attachment.originalName,
            size: attachment.size,
            href: `/api/share/${token}/attachments/${attachment.id}`
          }))}
        />
      </article>
      <p className="mt-3 text-right text-xs text-[#5f6368]">
        {t("sharedNoteUpdated")}: {updated}
      </p>
      <footer className="mt-auto flex items-center justify-center gap-2 pt-10 text-xs text-[#5f6368]">
        <Link href="/" className="inline-flex items-center gap-2 hover:text-[#202124]">
          <BrandMark className="h-5 w-5" />
          <span>{t("sharedNoteFooter")}</span>
        </Link>
      </footer>
    </div>
  );
}
