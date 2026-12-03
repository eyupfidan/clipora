import sharp from "sharp";

export async function stripImageMetadata(body: Buffer, mimeType: string) {
  if (mimeType === "image/gif") return body;

  const { pages = 1 } = await sharp(body).metadata();
  const isAnimated = pages > 1;
  const image = isAnimated
    ? sharp(body, { animated: true }).keepIccProfile()
    : sharp(body).rotate().keepIccProfile();

  switch (mimeType) {
    case "image/jpeg":
      return image.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    case "image/png":
      return image.png().toBuffer();
    case "image/webp":
      return image.webp({ quality: 90 }).toBuffer();
    case "image/avif":
      return image.avif({ quality: 70, effort: 4 }).toBuffer();
    default:
      return body;
  }
}
