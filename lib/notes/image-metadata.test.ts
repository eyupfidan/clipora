import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { stripImageMetadata } from "@/lib/notes/image-metadata";

const exif = {
  IFD0: { Make: "TestPhone" },
  IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1" }
};

function createImage() {
  return sharp({ create: { width: 40, height: 20, channels: 3, background: "#f00" } });
}

describe("stripImageMetadata", () => {
  it.each([
    ["image/jpeg", "jpeg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
    ["image/avif", "heif"]
  ] as const)("removes EXIF and GPS from %s", async (mimeType, expectedFormat) => {
    const format = mimeType.split("/")[1] as "jpeg" | "png" | "webp" | "avif";
    const input = await createImage().withExif(exif).toFormat(format).toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const output = await stripImageMetadata(input, mimeType);
    const metadata = await sharp(output).metadata();

    expect(metadata.exif).toBeUndefined();
    expect(metadata.format).toBe(expectedFormat);
  });

  it("applies EXIF orientation before stripping it", async () => {
    const input = await createImage().withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const metadata = await sharp(await stripImageMetadata(input, "image/jpeg")).metadata();

    expect(metadata.width).toBe(20);
    expect(metadata.height).toBe(40);
    expect(metadata.orientation).toBeUndefined();
  });

  it("returns GIF files unchanged", async () => {
    const input = Buffer.from("GIF89a");
    expect(await stripImageMetadata(input, "image/gif")).toBe(input);
  });
});
