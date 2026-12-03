import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it, vi } from "vitest";

const created = new Date("2026-12-01T10:00:00Z");

vi.mock("@/lib/database/prisma", () => ({
  prisma: {
    label: { findMany: vi.fn(async () => [{ id: "l1", name: "İş", icon: null, position: 0, createdAt: created }]) },
    note: {
      findMany: vi.fn(async () => [
        {
          id: "note1",
          title: "Toplantı / Notları",
          content: "- [x] Gündem\n- [ ] Karar",
          color: "#ffffff",
          isPinned: true,
          isArchived: false,
          isDeleted: false,
          showOnHomepage: true,
          createdAt: created,
          updatedAt: created,
          labels: [{ label: { name: "İş" } }],
          images: [{ id: "img1", originalName: "foto.jpg", mimeType: "image/jpeg", size: 3, storageName: "a.jpg" }],
          attachments: [{ id: "att1", originalName: "rapor.pdf", mimeType: "application/pdf", size: 4, storageName: "b.pdf" }]
        },
        {
          id: "note2",
          title: "",
          content: "Başlıksız",
          color: "#ffffff",
          isPinned: false,
          isArchived: true,
          isDeleted: false,
          showOnHomepage: true,
          createdAt: created,
          updatedAt: created,
          labels: [],
          images: [{ id: "img2", originalName: "kayip.png", mimeType: "image/png", size: 1, storageName: "missing.png" }],
          attachments: []
        }
      ])
    },
    journalEntry: {
      findMany: vi.fn(async () => [
        {
          id: "j1",
          entryDate: "2026-12-02",
          title: "Güzel gün",
          content: "Yürüyüş",
          color: "#fffdf7",
          mood: 5,
          createdAt: created,
          updatedAt: created,
          images: [],
          attachments: []
        }
      ])
    }
  }
}));

function streamOf(bytes: number[]) {
  return {
    status: 200 as const,
    headers: {},
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(bytes.slice(0, 1)));
        controller.enqueue(new Uint8Array(bytes.slice(1)));
        controller.close();
      }
    })
  };
}

vi.mock("@/lib/notes/images", () => ({
  openStoredImage: vi.fn(async (storageName: string) => {
    if (storageName === "missing.png") throw new Error("ENOENT");
    return streamOf([1, 2, 3]);
  })
}));

vi.mock("@/lib/notes/attachments", () => ({
  openStoredAttachment: vi.fn(async () => streamOf([4, 5, 6, 7]))
}));

const { createBackupStream, sanitizeFileName } = await import("@/lib/export/backup");

async function readZip() {
  const buffer = new Uint8Array(await new Response(createBackupStream("user1")).arrayBuffer());
  return unzipSync(buffer);
}

describe("createBackupStream", () => {
  it("produces a valid zip with data, markdown and streamed media", async () => {
    const files = await readZip();
    const names = Object.keys(files).sort();

    expect(names).toEqual([
      "journal.json",
      "journal/2026-12-02.md",
      "labels.json",
      "manifest.json",
      "media/notes/note1/att1-rapor.pdf",
      "media/notes/note1/img1-foto.jpg",
      "notes.json",
      "notes/Toplantı - Notları.md",
      "notes/untitled.md"
    ]);

    expect([...files["media/notes/note1/img1-foto.jpg"]]).toEqual([1, 2, 3]);
    expect([...files["media/notes/note1/att1-rapor.pdf"]]).toEqual([4, 5, 6, 7]);

    const notes = JSON.parse(strFromU8(files["notes.json"]));
    expect(notes[0].labels).toEqual(["İş"]);
    expect(notes[0].images[0].path).toBe("media/notes/note1/img1-foto.jpg");

    const journal = JSON.parse(strFromU8(files["journal.json"]));
    expect(journal[0].mood).toBe(5);

    const manifest = JSON.parse(strFromU8(files["manifest.json"]));
    expect(manifest.counts).toEqual({ labels: 1, notes: 2, journalEntries: 1 });
    expect(manifest.missingFiles).toEqual(["media/notes/note2/img2-kayip.png"]);

    const markdown = strFromU8(files["notes/Toplantı - Notları.md"]);
    expect(markdown).toContain("# Toplantı / Notları");
    expect(markdown).toContain("- [x] Gündem");
    expect(markdown).toContain("labels: [\"İş\"]");
    expect(markdown).toContain("![foto.jpg](../media/notes/note1/img1-foto.jpg)");
  });
});

describe("sanitizeFileName", () => {
  it("removes path separators and reserved characters", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("-..-etc-passwd");
    expect(sanitizeFileName('a:b*c?"d<e>f|g')).toBe("a-b-c--d-e-f-g");
    expect(sanitizeFileName("   ", "fallback")).toBe("fallback");
  });
});
