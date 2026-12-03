import "server-only";

import { strToU8, Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { prisma } from "@/lib/database/prisma";
import { openStoredAttachment } from "@/lib/notes/attachments";
import { openStoredImage } from "@/lib/notes/images";
import type { StoredFile } from "@/lib/storage/stored-file";

type MediaRef = { id: string; originalName: string; mimeType: string; size: number; storageName: string };

export function sanitizeFileName(value: string, fallback = "file") {
  const cleaned = Array.from(value.normalize("NFKC"), (char) => (char.charCodeAt(0) < 32 ? "-" : char))
    .join("")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 80);
  return cleaned || fallback;
}

function mediaPath(folder: string, item: MediaRef) {
  return `media/${folder}/${item.id}-${sanitizeFileName(item.originalName)}`;
}

function describeMedia(folder: string, item: MediaRef) {
  return { id: item.id, originalName: item.originalName, mimeType: item.mimeType, size: item.size, path: mediaPath(folder, item) };
}

export function noteToMarkdown(note: {
  title: string;
  content: string;
  labels: string[];
  createdAt: Date;
  updatedAt: Date;
  isPinned: boolean;
  isArchived: boolean;
  isDeleted: boolean;
  images: { path: string; originalName: string }[];
  attachments: { path: string; originalName: string }[];
}) {
  const lines = [
    "---",
    `created: ${note.createdAt.toISOString()}`,
    `updated: ${note.updatedAt.toISOString()}`,
    `labels: [${note.labels.map((label) => JSON.stringify(label)).join(", ")}]`,
    `pinned: ${note.isPinned}`,
    `archived: ${note.isArchived}`,
    `trashed: ${note.isDeleted}`,
    "---",
    ""
  ];
  if (note.title) lines.push(`# ${note.title}`, "");
  if (note.content) lines.push(note.content, "");
  for (const image of note.images) lines.push(`![${image.originalName}](../${image.path})`);
  for (const attachment of note.attachments) lines.push(`- [${attachment.originalName}](../${attachment.path})`);
  return `${lines.join("\n").trimEnd()}\n`;
}

async function pushStream(entry: ZipPassThrough, file: StoredFile) {
  if (!file.body) {
    entry.push(new Uint8Array(0), true);
    return;
  }
  const reader = file.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    entry.push(value, false);
  }
  entry.push(new Uint8Array(0), true);
}

export function createBackupStream(userId: string) {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let failed = false;
      const zip = new Zip((error, chunk, final) => {
        if (failed) return;
        if (error) {
          failed = true;
          controller.error(error);
          return;
        }
        controller.enqueue(chunk);
        if (final) controller.close();
      });

      const addText = (path: string, text: string) => {
        const entry = new ZipDeflate(path, { level: 6 });
        zip.add(entry);
        entry.push(strToU8(text), true);
      };

      const missingFiles: string[] = [];
      const addMedia = async (path: string, open: () => Promise<StoredFile>) => {
        let file: StoredFile;
        try {
          file = await open();
        } catch {
          missingFiles.push(path);
          return;
        }
        const entry = new ZipPassThrough(path);
        zip.add(entry);
        await pushStream(entry, file);
      };

      try {
        const [labels, notes, journal] = await Promise.all([
          prisma.label.findMany({ where: { userId }, orderBy: { position: "asc" }, select: { id: true, name: true, icon: true, position: true, createdAt: true } }),
          prisma.note.findMany({
            where: { userId },
            orderBy: { createdAt: "asc" },
            include: {
              labels: { include: { label: { select: { name: true } } } },
              images: { orderBy: { createdAt: "asc" } },
              attachments: { orderBy: { createdAt: "asc" } }
            }
          }),
          prisma.journalEntry.findMany({
            where: { userId },
            orderBy: { entryDate: "asc" },
            include: { images: { orderBy: { createdAt: "asc" } }, attachments: { orderBy: { createdAt: "asc" } } }
          })
        ]);

        const notesJson = notes.map((note) => ({
          id: note.id,
          title: note.title,
          content: note.content,
          color: note.color,
          isPinned: note.isPinned,
          isArchived: note.isArchived,
          isDeleted: note.isDeleted,
          showOnHomepage: note.showOnHomepage,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt,
          labels: note.labels.map((entry) => entry.label.name),
          images: note.images.map((image) => describeMedia(`notes/${note.id}`, image)),
          attachments: note.attachments.map((attachment) => describeMedia(`notes/${note.id}`, attachment))
        }));

        const journalJson = journal.map((entry) => ({
          id: entry.id,
          entryDate: entry.entryDate,
          title: entry.title,
          content: entry.content,
          color: entry.color,
          mood: entry.mood,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          images: entry.images.map((image) => describeMedia(`journal/${entry.entryDate}`, image)),
          attachments: entry.attachments.map((attachment) => describeMedia(`journal/${entry.entryDate}`, attachment))
        }));

        addText("labels.json", JSON.stringify(labels, null, 2));
        addText("notes.json", JSON.stringify(notesJson, null, 2));
        addText("journal.json", JSON.stringify(journalJson, null, 2));

        const usedNames = new Set<string>();
        for (const note of notesJson) {
          const base = sanitizeFileName(note.title, "untitled");
          const name = usedNames.has(base.toLocaleLowerCase("en-US")) ? `${base}-${note.id.slice(-6)}` : base;
          usedNames.add(name.toLocaleLowerCase("en-US"));
          addText(`notes/${name}.md`, noteToMarkdown(note));
        }

        for (const entry of journalJson) {
          addText(`journal/${entry.entryDate}.md`, noteToMarkdown({ ...entry, labels: [], isPinned: false, isArchived: false, isDeleted: false }));
        }

        for (const note of notes) {
          for (const image of note.images) await addMedia(mediaPath(`notes/${note.id}`, image), () => openStoredImage(image.storageName));
          for (const attachment of note.attachments) await addMedia(mediaPath(`notes/${note.id}`, attachment), () => openStoredAttachment(attachment.storageName));
        }
        for (const entry of journal) {
          for (const image of entry.images) await addMedia(mediaPath(`journal/${entry.entryDate}`, image), () => openStoredImage(image.storageName));
          for (const attachment of entry.attachments) await addMedia(mediaPath(`journal/${entry.entryDate}`, attachment), () => openStoredAttachment(attachment.storageName));
        }

        addText("manifest.json", JSON.stringify({
          app: "Clipora",
          formatVersion: 1,
          exportedAt: new Date().toISOString(),
          counts: { labels: labels.length, notes: notes.length, journalEntries: journal.length },
          missingFiles
        }, null, 2));
        zip.end();
      } catch (error) {
        failed = true;
        console.error("[export] Backup failed", error);
        controller.error(error);
      }
    }
  });
}
