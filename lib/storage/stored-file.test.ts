import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseByteRange } from "@/lib/storage/byte-range";
import { openStoredFile } from "@/lib/storage/stored-file";

describe("parseByteRange", () => {
  it.each([
    ["bytes=0-9", { start: 0, end: 9 }],
    ["bytes=10-", { start: 10, end: 99 }],
    ["bytes=-10", { start: 90, end: 99 }],
    ["bytes=50-500", { start: 50, end: 99 }],
    ["bytes=-500", { start: 0, end: 99 }]
  ])("parses %s", (header, expected) => {
    expect(parseByteRange(header, 100)).toEqual(expected);
  });

  it.each(["bytes=100-", "bytes=20-10", "bytes=-0"])("rejects unsatisfiable %s", (header) => {
    expect(parseByteRange(header, 100)).toBe("unsatisfiable");
  });

  it.each([null, "", "bytes=-", "bytes=0-1,5-6", "items=0-1"])("ignores %s", (header) => {
    expect(parseByteRange(header, 100)).toBeNull();
  });
});

describe("openStoredFile with local storage", () => {
  let directory: string;
  let localPath: string;
  const content = "0123456789abcdefghij";

  beforeAll(async () => {
    delete process.env.STORAGE_DRIVER;
    directory = await mkdtemp(path.join(tmpdir(), "clipora-stored-file-"));
    localPath = path.join(directory, "file.txt");
    await writeFile(localPath, content);
  });

  afterAll(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  const location = () => ({ objectKey: "unused", localPath });

  it("streams the whole file", async () => {
    const file = await openStoredFile(location());
    expect(file.status).toBe(200);
    expect(file.headers["Content-Length"]).toBe("20");
    expect(file.headers["Accept-Ranges"]).toBe("bytes");
    expect(await new Response(file.body).text()).toBe(content);
  });

  it("streams a byte range", async () => {
    const file = await openStoredFile(location(), "bytes=5-9");
    expect(file.status).toBe(206);
    expect(file.headers["Content-Range"]).toBe("bytes 5-9/20");
    expect(file.headers["Content-Length"]).toBe("5");
    expect(await new Response(file.body).text()).toBe("56789");
  });

  it("returns 416 for an unsatisfiable range", async () => {
    const file = await openStoredFile(location(), "bytes=50-");
    expect(file.status).toBe(416);
    expect(file.body).toBeNull();
    expect(file.headers["Content-Range"]).toBe("bytes */20");
  });

  it("rejects a missing file", async () => {
    await expect(openStoredFile({ objectKey: "unused", localPath: path.join(directory, "missing") })).rejects.toThrow();
  });
});
